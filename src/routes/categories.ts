// Public + admin category routes: the public category list and the admin
// category-creation action.
//
// WHY THIS IS A SEPARATE MODULE (Phase 16.1 Batch 1A)
// These two routes lived inline inside server.ts's startServer(). server.ts
// constructs the whole application and calls startServer() at import time
// (Vite middleware, background sweeps, listeners) and exports nothing, so its
// inline routes cannot be mounted by a test. The Batch 1A forensic audit found
// that an administrator-created category was not propagating to the public
// surfaces, and proving that chain REQUIRES a real HTTP round-trip
// (create → GET /api/categories). routes/adminDisputes.ts was extracted for
// exactly this reason, and this follows the same pattern: the caller passes the
// REAL middleware and the REAL error helper in, so an integration test can mount
// an Express app around the REAL handlers.
//
// Category administration is English-only. The legacy `name_sw` database
// column is retained: new rows receive an empty string, and existing rows are
// preserved by the PUT route in server.ts. The field is not accepted as input
// and is not included in the public category DTO.
import type { Express } from 'express';
import { db } from '../db/database.ts';
import { isDatabaseConnectionError } from '../db/index.ts';
import { authenticateJWT } from '../services/auth.ts';
import { toPublicCategoryView } from '../services/categoryPublicView.ts';
import { validateCategoryIdFormat, parseCategoryNumber } from '../services/categoryValidation.ts';
import { isPublicClueStyle, PUBLIC_CLUE_STYLES } from '../services/publicRecognition.ts';

export interface PublicCategoryRouteDeps {
  /** The real sendServerError helper from server.ts. */
  sendServerError: (res: any, error: any, context: string) => void;
}

export interface AdminCategoryRouteDeps {
  /** The real requireCurrentAdminSession from server.ts (not importable — it is
   *  defined inside that module, which boots the app on import). */
  requireCurrentAdminSession: (req: any, res: any, next: any) => void;
  /** The real sendServerError helper from server.ts. */
  sendServerError: (res: any, error: any, context: string) => void;
}

export function registerPublicCategoryRoutes(app: Express, deps: PublicCategoryRouteDeps): void {
  const { sendServerError } = deps;

  app.get('/api/categories', async (req, res) => {
    try {
      // PHASE 16.1 BATCH 2 (CAT-04 + CAT-09) — PUBLIC CATEGORY LIST.
      //
      // Two things happen here and nothing else:
      //   1. ACTIVE ONLY. A deactivated category must not be offered for new
      //      work, so it is absent from this list — which is the single source
      //      every selector in the app reads (Finder, Owner, lost-report wizard,
      //      Agent verification, homepage explorer). Historical records that
      //      reference it are unaffected: they are resolved through
      //      `db.getCategories()` on the server and remain searchable.
      //   2. PUBLIC DTO. The raw configuration row is NOT serialized; see
      //      services/categoryPublicView.ts for the field-by-field rationale.
      //      The admin console reads GET /api/admin/categories instead, which
      //      still returns the complete record.
      const categories = await db.getActiveCategories();
      res.json(categories.map(toPublicCategoryView).filter(Boolean));
    } catch (e: any) {
      console.error('[API CATEGORIES ENGINE] Failed to fetch categories from database:', e);
      if (isDatabaseConnectionError(e)) {
        return res.status(503).json({
          error: "Service temporarily unavailable. Please try again shortly."
        });
      }
      sendServerError(res, e, 'CATEGORIES_FETCH_ERROR');
    }
  });
}

// The product Owner is a privileged platform identity. Do not confuse it
// with the ordinary "owner" claimant role used by people collecting an item:
// only an admin/Owner session carrying the admin username and revocable
// token-version claims can govern the shared category taxonomy.
function hasCategoryGovernanceAccess(user: any): boolean {
  return (user?.role === 'admin' || user?.role === 'owner') &&
    typeof user?.username === 'string' && user.username.trim().length > 0 &&
    typeof user?.tokenVersion === 'number';
}

export function registerAdminCategoryRoutes(app: Express, deps: AdminCategoryRouteDeps): void {
  const { requireCurrentAdminSession, sendServerError } = deps;

  // Finder proposals are separate from the live priced taxonomy. Admin and
  // Owner may review; approval never invents fees or creates an unpriced category.
  app.get('/api/admin/category-proposals', authenticateJWT, requireCurrentAdminSession, async (req, res) => {
    try {
      if (req.user?.role !== 'admin' && req.user?.role !== 'owner') {
        return res.status(403).json({ error: 'Admin or Owner access required.' });
      }
      if (req.user?.role !== 'admin' && req.user?.role !== 'owner') {
        return res.status(403).json({ error: 'Admin or Owner access required.' });
      }
      if (!hasCategoryGovernanceAccess(req.user)) {
        return res.status(403).json({ error: 'Admin or Owner access required.' });
      }
      const rawStatus = String(req.query.status ?? 'pending');
      const status = ['pending', 'approved', 'rejected', 'all'].includes(rawStatus)
        ? rawStatus as 'pending' | 'approved' | 'rejected' | 'all'
        : 'pending';
      return res.json(await db.getCategoryProposals(status));
    } catch (e: any) {
      sendServerError(res, e, 'CATEGORY_PROPOSALS_FETCH_ERROR');
    }
  });

  app.post('/api/admin/category-proposals/:id/decision', authenticateJWT, requireCurrentAdminSession, async (req, res) => {
    try {
      if (req.user?.role !== 'admin' && req.user?.role !== 'owner') {
        return res.status(403).json({ error: 'Admin or Owner access required.' });
      }
      if (!hasCategoryGovernanceAccess(req.user)) {
        return res.status(403).json({ error: 'Admin or Owner access required.' });
      }
      const decision = req.body?.decision;
      const reviewNote = typeof req.body?.reviewNote === 'string' ? req.body.reviewNote.trim() : '';
      if (decision !== 'approved' && decision !== 'rejected') {
        return res.status(400).json({ error: 'Choose approve or reject.' });
      }
      if (decision === 'rejected' && !reviewNote) {
        return res.status(400).json({ error: 'A reason is required when rejecting a category proposal.' });
      }
      if (reviewNote.length > 500) {
        return res.status(400).json({ error: 'Review note must be 500 characters or fewer.' });
      }
      const actor = String(req.user?.username ?? req.user?.userId ?? req.user?.role ?? 'admin');
      const proposal = await db.decideCategoryProposal(req.params.id, decision, actor, reviewNote);
      if (!proposal) {
        return res.status(409).json({ error: 'This proposal has already been reviewed or no longer exists. Refresh the list.' });
      }
      await db.logAudit(actor, decision === 'approved' ? 'CATEGORY_PROPOSAL_APPROVED' : 'CATEGORY_PROPOSAL_REJECTED',
        `Category proposal ${proposal.id} (${proposal.proposed_name}) ${decision}.`);
      return res.json({
        success: true,
        proposal,
        message: decision === 'approved'
          ? 'Proposal approved. Create the category through Category Management after setting its approved fee split and review policy.'
          : 'Category proposal rejected.',
      });
    } catch (e: any) {
      sendServerError(res, e, 'CATEGORY_PROPOSAL_DECISION_ERROR');
    }
  });

  app.post('/api/admin/categories', authenticateJWT, requireCurrentAdminSession, async (req, res) => {
    try {
      if (req.user?.role !== 'admin' && req.user?.role !== 'owner') {
        return res.status(403).json({ error: 'Admin or Owner access required.' });
      }
      if (!hasCategoryGovernanceAccess(req.user)) {
        return res.status(403).json({ error: 'Admin or Owner access required.' });
      }

      const {
        id, name_en, total_fee, finder_share, agent_share, platform_share, is_sensitive_document,
        base_fee, complexity_fee, delay_fee, ceiling_percent, finder_pct, agent_pct, platform_pct, finder_reward_cap,
        elevated_review, is_admin_modified, public_clue_style, is_active,
      } = req.body;

      // PHASE 16.1 BATCH 1 (CAT-19) — the id FORMAT and the VARCHAR(50) length are
      // now both enforced at the boundary. A 51+ character id previously passed
      // this regex and reached the database, where the column rejected it as a
      // 500. Format unchanged; only the storage limit was added.
      const idFormat = validateCategoryIdFormat(id);
      if (!idFormat.ok) {
        return res.status(400).json({ error: idFormat.error });
      }

      // P14A (P14-05) — allow-listed public-recognition masking style. An
      // OMITTED field keeps the existing default ('generic', applied by the DB
      // column); a supplied but unsupported value is rejected outright rather
      // than silently coerced.
      if (public_clue_style !== undefined && public_clue_style !== null && public_clue_style !== '') {
        if (!isPublicClueStyle(public_clue_style)) {
          return res.status(400).json({
            error: `public_clue_style must be one of: ${PUBLIC_CLUE_STYLES.join(', ')}.`
          });
        }
      }

      if (!name_en || typeof name_en !== 'string' || name_en.trim() === '') {
        return res.status(400).json({ error: 'An English category name is required.' });
      }

      const existing = await db.getCategory(id);
      if (existing) {
        return res.status(400).json({ error: 'That category ID already exists. Please use another one.' });
      }

      const numTotal = Number(total_fee);
      const numFinder = Number(finder_share);
      const numAgent = Number(agent_share);
      const numPlatform = Number(platform_share);

      if (isNaN(numTotal) || numTotal < 0 || isNaN(numFinder) || numFinder < 0 || isNaN(numAgent) || numAgent < 0 || isNaN(numPlatform) || numPlatform < 0) {
        return res.status(400).json({ error: 'The fee and every share must be numbers greater than or equal to zero.' });
      }

      // CHECK sum exactly to 2 decimal places to avoid standard JS float issues
      const total = parseFloat(numTotal.toFixed(2));
      const sumShares = parseFloat((numFinder + numAgent + numPlatform).toFixed(2));
      if (total !== sumShares) {
        return res.status(400).json({
          error: 'Split shares (finder + agent + platform) must sum to total fee exactly.'
        });
      }

      // -----------------------------------------------------------------------
      // PHASE 16.1 BATCH 1 (CAT-19) — Recovery Fee Engine fields are validated too.
      // -----------------------------------------------------------------------
      // Only the four flat share fields were checked above; these eight were cast
      // with a bare `Number()`, so "abc" became NaN, Infinity stayed Infinity and
      // a negative amount reached a Postgres CHECK constraint — all reported to
      // the admin as a 500. Amounts are now `>= 0` (matching the column CHECKs)
      // and percentages are `0 - 100`. An omitted field is still omitted, so the
      // database defaults keep applying exactly as before.
      const engineFeeFields: Array<[string, unknown, { min: number; max?: number }]> = [
        ['base_fee', base_fee, { min: 0 }],
        ['complexity_fee', complexity_fee, { min: 0 }],
        ['delay_fee', delay_fee, { min: 0 }],
        ['ceiling_percent', ceiling_percent, { min: 0, max: 100 }],
        ['finder_pct', finder_pct, { min: 0, max: 100 }],
        ['agent_pct', agent_pct, { min: 0, max: 100 }],
        ['platform_pct', platform_pct, { min: 0, max: 100 }],
        ['finder_reward_cap', finder_reward_cap, { min: 0 }],
      ];
      const engineFees: Record<string, number | undefined> = {};
      for (const [field, rawValue, rule] of engineFeeFields) {
        const parsed = parseCategoryNumber(rawValue, field, rule);
        if (!parsed.ok) {
          return res.status(400).json({ error: parsed.error });
        }
        if (parsed.supplied) engineFees[field] = parsed.value as number;
      }

      const newCat = await db.createCategory({
        id,
        name_en: name_en.trim(),
        // Legacy column remains NOT NULL; new English-only categories start empty.
        name_sw: '',
        total_fee: numTotal,
        finder_share: numFinder,
        agent_share: numAgent,
        platform_share: numPlatform,
        is_sensitive_document: is_sensitive_document !== false,
        // PHASE 16.1 BATCH 1A — the fee-flag asymmetry fix.
        //
        // The console's create form has always sent `is_admin_modified`
        // (AdminView.tsx), but this route never forwarded it and
        // db.createCategory had no parameter for it, so an administrator who
        // created a category with "use the flat fee verbatim" ticked silently got
        // the Recovery Fee Engine instead (the column landed on its `false`
        // default). The PUT path has always honoured it. The same convention is
        // applied here: a real boolean is honoured, and anything else is treated
        // as "not supplied" so the existing column default still applies — i.e.
        // omitting the field keeps today's behaviour exactly. No fee formula,
        // split or default is changed by this.
        is_admin_modified: typeof is_admin_modified === 'boolean' ? is_admin_modified : undefined,
        base_fee: engineFees.base_fee,
        complexity_fee: engineFees.complexity_fee,
        delay_fee: engineFees.delay_fee,
        ceiling_percent: engineFees.ceiling_percent,
        finder_pct: engineFees.finder_pct,
        agent_pct: engineFees.agent_pct,
        platform_pct: engineFees.platform_pct,
        finder_reward_cap: engineFees.finder_reward_cap === undefined ? null : engineFees.finder_reward_cap,
        elevated_review: !!elevated_review,
        // CAT-04 (Phase 16.1 Batch 2) — a new category is ACTIVE unless the
        // administrator explicitly says otherwise. Only a real boolean counts
        // (the same rule the `is_admin_modified` field already follows); anything
        // else is treated as "not supplied" so the column default applies.
        is_active: typeof is_active === 'boolean' ? is_active : undefined,
        // Omitted → undefined, so the column's own 'generic' default applies.
        public_clue_style: public_clue_style === undefined || public_clue_style === null || public_clue_style === ''
          ? undefined
          : public_clue_style,
      });

      const adminUser = req.user?.username || req.user?.userId || 'admin';
      await db.logAudit(
        adminUser,
        'CATEGORY_CREATED',
        `Admin created category: id=${id}, name=${name_en}, total_fee=${total_fee}, public_clue_style=${newCat?.public_clue_style ?? 'generic'}`
      );

      res.json({ success: true, category: newCat });
    } catch (e: any) {
      sendServerError(res, e, 'UNHANDLED_ROUTE_ERROR');
    }
  });
}

