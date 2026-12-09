import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import {
  ADMIN_SECTION_IDS,
  describeAdminSection,
  describeAdminSectionCopy,
} from '../components/admin/shell/adminNavRegistry';

// =============================================================================
// BATCH 2 — ADMIN CONSOLE SECTION CHROME
// =============================================================================
// The Batch 2 remediation was presentation-only, so almost everything it
// touched is already pinned elsewhere (adminConsoleShell.test.ts pins the
// console band + sidebar architecture, categoryFeePreview.test.ts pins the
// engine-backed fee preview, adminEscrowMetric.test.ts pins the escrow cards).
//
// These are the two invariants Batch 2 introduced that NOTHING else covers:
//   1. the found-item filters must keep VISIBLE labels (the forensic review of
//      Batch 1 found them demoted to screen-reader-only labels — a fix that is
//      silent, and therefore easy to regress);
//   2. the remaining legacy sections must not re-introduce a second page-level
//      heading or the raw palette status pills Batch 2 replaced with the shared
//      semantic Badge variants.
//
// Source-level tripwires in the established style of this repository (there is
// no jsdom / React Testing Library harness here — see adminConsoleShell.test.ts
// and claimsAdminUiBoundary.test.ts).
// =============================================================================

const repoRoot = path.resolve(__dirname, '../..');
const read = (rel: string) => fs.readFileSync(path.resolve(repoRoot, rel), 'utf8');
const adminView = read('src/components/AdminView.tsx');
const categoryDetail = read('src/components/admin/categories/AdminCategoryDetail.tsx');

// STAGE 4B — the Overview's presentation now lives in four contained components
// (components/admin/dashboard/Overview*.tsx). `code` is what an assertion about
// RENDERED MARKUP reads: AdminView plus those four files, so containing the
// markup cannot silently weaken a rule — a raw palette class, a hidden label or a
// collapsed semantic variant reappearing in ANY of the five files still fails.
// Assertions about the console's own chrome (the single heading band, the
// duplicated-description removals, the section copy wiring) keep reading
// `adminView` alone.
const OVERVIEW_ZONE_FILES = [
  'src/components/admin/dashboard/OverviewStatusStrip.tsx',
  'src/components/admin/dashboard/OverviewAttentionZone.tsx',
  'src/components/admin/dashboard/OverviewMoneyZone.tsx',
  'src/components/admin/dashboard/OverviewActivityZone.tsx',
];
const consoleSource = [adminView, ...OVERVIEW_ZONE_FILES.map(read), categoryDetail].join('\n');

/** De-comment, so an assertion is about shipped code and not about the prose
 *  that explains it (several Batch 2 comments quote the old class names). */
const code = consoleSource
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/^[ \t]*\/\/.*$/gm, '');

describe('Batch 2: the console has ONE page-level heading per section', () => {
  it('keeps the single authoritative title band', () => {
    // UX-15B moved this band onto the UX-01 type ladder: the same 20/28 → 24/32
    // responsive pair the old `text-xl sm:text-2xl` expressed, now as the
    // sanctioned semantic heading steps (text-subsection → text-section) with
    // the appearance text token. It is still the console's ONE page-level <h1>.
    expect(adminView).toContain(
      '<h1 className="text-subsection sm:text-section font-extrabold tracking-tight text-[var(--appearance-text-primary)]">',
    );
  });

  it('does not re-introduce a competing section title below that band', () => {
    // The four duplicated presentation headings Batch 2 removed.
    expect(adminView).not.toContain('{t.ledgerTitle}');
    expect(adminView).not.toContain('Flagged for Manual Review');
    expect(adminView).not.toContain('User Payment Strikes</h2>');
    expect(adminView).not.toContain('Categories & Pricing</h2>');
  });

  it('does not re-introduce the duplicated section descriptions', () => {
    expect(adminView).not.toContain('{t.disputeDesc}');
    expect(adminView).not.toContain('Monitor registered physical drop-off stations');
    expect(adminView).not.toContain('Live real-time registry of all items uploaded by finders');
  });
});

describe('Batch 2: found-item filter labels stay VISIBLE', () => {
  it('renders the three filters with real labels, not sr-only ones', () => {
    // A label immediately followed by the control id — with no `hideLabel`
    // between them — is exactly what makes the label visible.
    expect(code).toMatch(/label="Search Items"\s*\n\s*id="item-search"/);
    expect(code).toMatch(/label="Status"\s*\n\s*id="item-status-filter"/);
    expect(code).toMatch(/label="Review Flag"\s*\n\s*id="item-flag-filter"/);
  });

  it('does not hide them again behind hideLabel', () => {
    expect(code).not.toMatch(/label="Search Items"\s*\n\s*hideLabel/);
    expect(code).not.toMatch(/label="Status"\s*\n\s*hideLabel/);
    expect(code).not.toMatch(/label="Review Flag"\s*\n\s*hideLabel/);
  });

  it('leaves the filtering binding untouched', () => {
    expect(code).toContain('value={itemSearch}');
    expect(code).toContain('value={itemStatusFilter}');
    expect(code).toContain('value={itemFlagFilter}');
  });
});

describe('Batch 2: legacy status pills use the shared design system', () => {
  it('no raw informational/palette pill classes remain', () => {
    expect(code).not.toContain('bg-blue-50 text-blue-700');
    expect(code).not.toContain('bg-purple-50 text-purple-700');
    expect(code).not.toContain('bg-orange-50 text-orange-700');
  });

  it('the ledger type labels keep their distinct semantic variants', () => {
    expect(code).toContain("entry.type === 'payment_received' ? 'info'");
    expect(code).toContain("entry.type === 'finder_payout' ? 'success'");
    expect(code).toContain("entry.type === 'agent_payout' ? 'warning'");
  });

  it('the strike status vocabulary is the drawing’s, and the thresholds are unchanged', () => {
    // STEP 15 (GROUP H - item 14): the ladder moved off AdminView into the board's
    // read model, and the pill text is now the DRAWING's (`Blocked from claims` /
    // `1 away from limit`). The escalation THRESHOLD did not move: the model compares
    // against the policy constant, so `>= 3` cannot be re-typed into a cell.
    const model = read('src/components/admin/strikes/strikesBoard.ts');
    const table = read('src/components/admin/strikes/AdminPaymentStrikeTable.tsx');
    const detail = read('src/components/admin/strikes/AdminPaymentStrikeDetail.tsx');
    expect(model).toContain("blocked: 'Blocked from claims'");
    expect(model).toContain("'near-limit': '1 away from limit'");
    expect(model).toContain("clear: 'Clear'");
    expect(model).toContain('active >= STRIKE_LIMIT');
    expect(model).toContain('active === STRIKE_LIMIT - 1');
    // Rendered as the shared semantic Badge, never as a raw palette class.
    expect(table).toContain('TONE_TO_VARIANT');
    expect(detail).toContain('<Badge variant={TONE_TO_VARIANT[state]}');
    expect(table).not.toContain('Warning active');
    expect(table).not.toContain('bg-red-');
  });
});

describe('Batch 2: the actions those sections drive are still wired', () => {
  it('keeps the ledger / strikes / review / category action handlers', () => {
    // BATCH 3 — the legacy release CONTROL is gone from the console, but its
    // HANDLER stays declared because adminConsoleUx15CDE.test.ts uses that
    // declaration as the end marker of its UX-15E review-flow slice. This pins
    // the declaration (and the console's current payout control) only: that the
    // endpoint itself still works is proved by the server/API compatibility
    // tests (lifecycleHttpE2E.test.ts), never by a handler being declared.
    expect(code).toContain('const handleReleaseSettlementNow = async (claimId: string)');
    expect(code).not.toContain('onClick={() => handleReleaseSettlementNow(ps.claimId)}');
    // The ledger's CURRENT action — the confirmed payout step — is still wired.
    expect(code).toContain('onClick={() => promptSettlementPayoutConfirmation(ps.claimId)}');
    expect(code).toContain('onClick={() => handleClearStrikes(strike.phone)}');
    // Group H moved category row actions into the selected detail panel. AdminView
    // still supplies the original guarded handlers; the panel only invokes callbacks.
    expect(adminView).toContain('onDelete={(category) => handleDeleteCategory(category.id, category.name_en)}');
    expect(adminView).toContain("onEdit={(category) => resetCategoryForm('edit', category)}");
    expect(code).toContain('onClick={() => onDelete(category)}');
    expect(code).toContain('onClick={() => onEdit(category)}');
    // STEP 15 (GROUP H - item 14) — the strike clear is now ONE panel prop that the
    // drawn table and panel both call; the handler itself is unchanged.
    expect(code).toContain('onClearStrikes={(row) => handleClearStrikes(row.phone_number)}');
    // STEP 14 (GROUP H - item 13) — the category row's three controls moved with the
    // row into `AdminCategoryDetail`, and STEP 15 moved the strike clear into the
    // strikes board. These are the console's own call sites into those panels, so the
    // SAME handlers (`handleDeleteCategory`, `resetCategoryForm('edit')`) are pinned.
    expect(code).toContain('onDelete={(category) => handleDeleteCategory(category.id, category.name_en)}');
    expect(code).toContain("onEdit={(category) => resetCategoryForm('edit', category)}");
    expect(code).toContain('onClick={() => handleRejectAsSpam(selectedReviewItem.id)}');
  });

  it('keeps the two submit forms as real submits', () => {
    expect(code).toContain('onSubmit={handleSaveCategory}');
    expect(code).toContain('onSubmit={handleSaveReview}');
    // Both Save actions must remain real submit buttons — a design-system
    // Button defaults to type="button", so dropping the explicit submit would
    // silently stop the form from ever being sent.
    const submitButtons = [...code.matchAll(/<Button\s[^>]*type="submit"/g)];
    expect(submitButtons.length).toBeGreaterThanOrEqual(2);
  });
});

describe('ADM-003: the Payment Strikes section says WHOSE strikes it lists', () => {
  // The defect: the section description said "agent strikes", which sent an
  // operator looking for an agent's standing — that is reviewed in the Agents
  // Hub. The rows here come from `claim_payment_strikes`, keyed by the CLAIMANT's
  // phone number, so the copy must name the claimant and the restriction those
  // failed payments trigger.
  const copy = describeAdminSectionCopy('strikes');
  const navItem = describeAdminSection('strikes')?.item;

  it('describes claimant payment-failure strikes, not anything an agent accrues', () => {
    expect(copy.description).toBe(
      'Review claimant payment-failure strikes and the restrictions they trigger.',
    );
    expect(copy.description).toMatch(/claimant/i);
    expect(copy.description).not.toMatch(/agent/i);
  });

  it('states the consequence the section exists for', () => {
    expect(copy.description).toMatch(/restriction/i);
  });

  it('keeps the label, the title and the section id unchanged', () => {
    // A copy-only fix: no route, permission check or pinned label may move.
    expect(copy.title).toBe('Payment Strikes');
    expect(navItem?.label).toBe('Payment Strikes');
    expect(ADMIN_SECTION_IDS).toContain('strikes');
  });

  it('is the copy the console band actually renders', () => {
    expect(adminView).toContain('const sectionCopy = describeAdminSectionCopy(activeTab);');
    expect(adminView).toContain('{sectionCopy.description}');
    // The retired wording must not survive anywhere in the console source.
    expect(adminView).not.toContain('agent strikes');
  });
});
