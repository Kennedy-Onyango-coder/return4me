import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { db } from '../db/database';
import { db as drizzleDb } from '../db/index';
import { items } from '../db/schema';
import { eq } from 'drizzle-orm';
import { testRunId } from '../db/__tests__/ensureTestCategory';
import { administrativeUnitsForCounty } from '../config/kenyaAdministrativeUnits';
import { resolveCountyName } from '../config/kenyaCounties';
import { registerFinderReportRoutes } from '../routes/finderReport';
import { registerClaimPaymentRoutes } from '../routes/claimPayments';
import {
  PRICING_MODE_FLAT_ADMIN_OVERRIDE,
  PRICING_MODE_RECOVERY_FEE_ENGINE,
  resolveCategoryPricingMode,
  resolveItemLockedPricing,
  type FeeEngineCategoryInput,
} from '../services/feeEngine';

// =============================================================================
// ISSUE A — ADMIN CATEGORY PRICE CHANGE MUST CONTROL THE PRICE OF NEW ITEMS
// =============================================================================
// THE PRODUCTION OBSERVATION
//   An administrator changed a USB cable category price from KES 200 to KES 100
//   in the Admin Dashboard. The save succeeded and the live admin list showed the
//   new price. A NEW USB cable was then reported, a claim was created, and the
//   claimant's M-Pesa payment was for KES 200.
//
// WHY IT HAPPENED
//   The category was in the RECOVERY FEE ENGINE mode (is_admin_modified === false).
//   In that mode the four flat fields are stored but do not price the item: the
//   assigned Agent's verification route resolves the Admin-configured engine
//   snapshot and locks the resulting total and payout split.
//   The administrator had edited the one field that mode ignores — and because the
//   console presented that flat Total Fee as if it were authoritative, nothing
//   said so.
//
// WHAT THESE TESTS PIN
//   The two modes are explicit, testable and non-overlapping; the mode is stated
//   to the administrator; the server refuses an ambiguous request; and a change to
//   an already-locked fee is impossible.
//
// These tests mount the real Finder report and claim payment-session handlers.
// The fixture applies the same fee-engine resolver after the report to represent
// completed Agent verification; source-contract and database tests separately pin
// the real Agent route and transactional price-lock behavior.
// =============================================================================

const repoRoot = path.resolve(__dirname, '../..');
const read = (rel: string) => fs.readFileSync(path.resolve(repoRoot, rel), 'utf8');
const SERVER_RAW = read('src/server.ts');
const ADMIN_VIEW = read('src/components/AdminView.tsx');
const FINDER_REPORT = read('src/routes/finderReport.ts');
const AGENT_OPS = read('src/routes/agentOps.ts');
const AGENT_QUEUE_VIEW = read('src/services/agentQueueView.ts');
const AGENT_QUEUE_UI = read('src/components/agent/AgentVerificationPanel.tsx');
const PUBLIC_CATEGORY_VIEW = read('src/services/categoryPublicView.ts');
const OWNER_VIEW = read('src/components/OwnerView.tsx');
const SOCIAL_SERVICE = read('src/services/social.ts');
const CLAIM_PAYMENTS = read('src/routes/claimPayments.ts');

const RUN = testRunId;
const COUNTY = resolveCountyName('Nairobi') ?? 'Nairobi City';
const ADMIN_UNIT = administrativeUnitsForCounty(COUNTY)[0]?.id ?? '';
// A real PNG header + minimal payload: passes isValidImageSignature() because the
// magic bytes are genuinely present (image validation is not weakened for tests).
const PNG_B64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
const SENSITIVE_PREVIEW_B64 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAYAAACqaXHeAAAAl0lEQVR4nO3QMREAIBDAsJfIjBLcg4wMdMje66yz789GB2gN0AFaA3SA1gAdoDVAB2gN0AFaA3SA1gAdoDVAB2gN0AFaA3SA1gAdoDVAB2gN0AFaA3SA1gAdoDVAB2gN0AFaA3SA1gAdoDVAB2gN0AFaA3SA1gAdoDVAB2gN0AFaA3SA1gAdoDVAB2gN0AFaA3SA1gAdoD3o7hH/Pz77pwAAAABJRU5ErkJggg==';
const TODAY_IN_KENYA = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Nairobi' }).format(new Date());

let server: any;
let base = '';
let phoneCounter = 0;
const nextFinderPhone = () => `+2547${String(710000000 + RUN.length * 1000 + (phoneCounter += 1)).slice(-8)}`;

const http = async (pathname: string, body: any) => {
  const res = await fetch(base + pathname, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  let json: any = null;
  try { json = JSON.parse(text); } catch { json = null; }
  return { status: res.status, json, text: text.slice(0, 400) };
};

const passThrough = (_req: any, _res: any, next: any) => next();

beforeAll(async () => {
  const app = express();
  app.use(express.json());
  const sendServerError = (res: any, error: any, _context: string) =>
    res.status(500).json({ error: error?.message || String(error) });

  registerFinderReportRoutes(app, {
    sendServerError,
    pauseSettingKey: (scope: string) => `pause_${scope}`,
    isPlatformOperationPaused: async () => false,
    PAUSED_MESSAGES: { reports: 'Reports are paused.' },
    // The SAME limiter objects server.ts shares. Pass-through here because a rate
    // limiter is not this suite's subject, and one shared bucket across tests
    // would make the assertions order-dependent.
    reportLimiter: passThrough,
    ocrAnalyzeLimiter: passThrough,
  });

  registerClaimPaymentRoutes(app, {
    sendServerError,
    // Injected exactly as server.ts injects them (both are inline in server.ts and
    // cannot be imported). This suite's subject is the FEE, so claimability is
    // allowed and expiry is a no-op — neither can manufacture the amount.
    canCreateClaim: async () => ({ allowed: true }),
    claimabilityErrorMessage: (reason: string) => `not claimable: ${reason}`,
    checkClaimExpiry: async (claim: any) => claim,
    isPlatformOperationPaused: async () => false,
    pauseSettingKey: (scope: string) => `pause_${scope}`,
    PAUSED_MESSAGES: { payments: 'Payments are paused.' },
    claimGuessLimiter: passThrough,
    paymentSessionStatusLimiter: passThrough,
    claimStatusPollLimiter: passThrough,
    processClaimPaymentConfirmed: async () => null,
  });

  server = await new Promise<any>((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  base = `http://127.0.0.1:${server.address().port}`;
});

afterAll(async () => {
  if (server) await new Promise<void>((resolve) => server.close(() => resolve()));
});

// ---------------------------------------------------------------------------
// Fixtures. The engine configuration is held CONSTANT across the mode tests, so a
// MODE 2 category prices at exactly KES 200 (200 + 0 + 0) whatever the flat fields
// say — which is what makes "flat 100 vs locked 200" a genuine discrimination
// rather than an accident of column defaults.
// ---------------------------------------------------------------------------
const engineConfig = (): FeeEngineCategoryInput => ({
  base_fee: 200,
  complexity_fee: 0,
  delay_fee: 0,
  ceiling_percent: 10,
  finder_pct: 33,
  agent_pct: 25,
  platform_pct: 42,
  finder_reward_cap: null,
});

async function createCategory(
  id: string, total: number, finder: number, agent: number, platform: number, isAdminModified: boolean,
) {
  await db.createCategory({
    id,
    name_en: `Pricing Authority ${id}`,
    name_sw: `Mamlaka ya Bei ${id}`,
    total_fee: total,
    finder_share: finder,
    agent_share: agent,
    platform_share: platform,
    is_sensitive_document: false,
    is_admin_modified: isAdminModified,
    ...engineConfig(),
  });
}

/** The same persistence call the admin PUT route makes, carrying the same mode flag. */
async function updateCategory(
  id: string, total: number, finder: number, agent: number, platform: number, isAdminModified: boolean,
) {
  await db.updateCategory(id, {
    name_en: `Pricing Authority ${id}`,
    name_sw: `Mamlaka ya Bei ${id}`,
    total_fee: total,
    finder_share: finder,
    agent_share: agent,
    platform_share: platform,
    is_sensitive_document: false,
    is_admin_modified: isAdminModified,
  });
}

/**
 * Reports through the REAL Finder route, then applies the same category-price
 * resolver used by the Agent verification route to simulate the completed,
 * physically inspected handoff. The Finder report itself must remain unpriced.
 * The real Agent route's use of this resolver is pinned below by source contract.
 */
async function reportItem(categoryId: string) {
  const finderPhone = nextFinderPhone();
  const r = await http('/api/items/report', {
    // A legacy client may still send categoryId; the new Finder flow ignores it.
    categoryId,
    itemName: 'Pricing-authority fixture item',
    photoBase64: PNG_B64,
    sensitivePreviewBase64: SENSITIVE_PREVIEW_B64,
    foundDate: TODAY_IN_KENYA,
    locationDescription: 'Kenyatta Avenue, Nairobi',
    foundCounty: 'Nairobi',
    administrativeUnitId: ADMIN_UNIT,
    finderPhone,
    finderEmail: 'pricing-finder@example.test',
    description: 'Item reported by the pricing-authority suite',
  });
  expect(r.status, `report failed: ${r.text}`).toBe(200);
  const itemId = String(r.json?.item?.id || '');
  expect(itemId).toBeTruthy();
  const reported = await db.getItem(itemId);
  expect(reported, 'the reported item must be persisted').toBeTruthy();
  expect(reported?.category_id, 'Finder cannot assign the authoritative category').toBeNull();
  expect(reported?.locked_total_fee, 'Finder reports must not lock a price').toBeNull();

  const category = await db.getCategory(categoryId);
  expect(category, 'the Admin-configured category must exist').toBeTruthy();
  const pricing = resolveItemLockedPricing(category as any, null);
  await drizzleDb.update(items).set({
    verified_category_id: categoryId,
    verification_status: 'confirmed_as_reported',
    physically_verified_at: new Date(),
    is_sensitive_document: category!.is_sensitive_document !== false,
    locked_total_fee: String(pricing.totalFee),
    locked_finder_share: String(pricing.finderShare),
    locked_agent_share: String(pricing.agentShare),
    locked_platform_share: String(pricing.platformShare),
  }).where(eq(items.id, itemId));
  await db.updateItemStatus(itemId, 'at_agent');

  const item = await db.getItem(itemId);
  expect(item?.verified_category_id).toBe(categoryId);
  expect(item?.locked_total_fee).toBe(pricing.totalFee);
  return { item: item!, finderPhone };
}

// ===========================================================================
// THE MODE CONTRACT — one definition of the mode, one definition of the price
// ===========================================================================
describe('the pricing-mode contract has exactly two modes', () => {
  it('is_admin_modified === true is MODE 1, and nothing else ever is', () => {
    expect(resolveCategoryPricingMode({ is_admin_modified: true })).toBe(PRICING_MODE_FLAT_ADMIN_OVERRIDE);
    for (const value of [false, undefined, null] as const) {
      expect(resolveCategoryPricingMode({ is_admin_modified: value }))
        .toBe(PRICING_MODE_RECOVERY_FEE_ENGINE);
    }
    // A missing category can never be treated as a flat override.
    expect(resolveCategoryPricingMode(undefined)).toBe(PRICING_MODE_RECOVERY_FEE_ENGINE);
  });

  it('MODE 1 locks the flat fields verbatim and ignores the engine config entirely', () => {
    const locked = resolveItemLockedPricing({
      ...engineConfig(),
      is_admin_modified: true,
      total_fee: 100, finder_share: 25, agent_share: 35, platform_share: 40,
    }, null);
    expect(locked.mode).toBe(PRICING_MODE_FLAT_ADMIN_OVERRIDE);
    expect(locked.totalFee).toBe(100);
    expect(locked.finderShare).toBe(25);
    expect(locked.agentShare).toBe(35);
    expect(locked.platformShare).toBe(40);
    // The flat override has no ceiling concept: declared value cannot move it.
    expect(resolveItemLockedPricing({
      ...engineConfig(),
      is_admin_modified: true,
      total_fee: 100, finder_share: 25, agent_share: 35, platform_share: 40,
    }, 10).totalFee).toBe(100);
  });

  it('MODE 2 prices from the engine and ignores the flat fields', () => {
    const locked = resolveItemLockedPricing({
      ...engineConfig(),
      is_admin_modified: false,
      total_fee: 100, finder_share: 25, agent_share: 35, platform_share: 40,
    }, null);
    expect(locked.mode).toBe(PRICING_MODE_RECOVERY_FEE_ENGINE);
    expect(locked.totalFee).toBe(200);   // 200 + 0 + 0, NOT the flat 100
    expect(locked.finderShare).toBe(66); // documented 33% of 200
    expect(locked.agentShare).toBe(50);
    expect(locked.platformShare).toBe(84);
  });

  it('the Agent verification route resolves the Admin-configured price through the shared resolver', () => {
    expect(AGENT_OPS).toContain('resolveItemLockedPricing(verifiedCategory as any, null)');
    expect(AGENT_OPS).toContain('totalFee: pricing.totalFee');
    expect(FINDER_REPORT).toContain('locked_total_fee: null');
    expect(FINDER_REPORT).toContain('category_id: null');
  });
});

// ===========================================================================
// TEST 1 — a FLAT price change controls the price of NEW items
// ===========================================================================
describe('TEST 1 — changing the flat price changes what a new item is charged', () => {
  const CATEGORY = `TEST-PRICE-FLAT-${RUN}`;
  const OWNER_PHONE = `+2547${String(720000000 + RUN.length).slice(-8)}`;

  it('legacy flat fixture uses the documented 33 / 25 / 42 split', async () => {
    await createCategory(CATEGORY, 200, 66, 50, 84, true);
    expect(resolveCategoryPricingMode(await db.getCategory(CATEGORY))).toBe(PRICING_MODE_FLAT_ADMIN_OVERRIDE);

    const { item } = await reportItem(CATEGORY);
    expect(item.locked_total_fee).toBe(200);
    expect(item.locked_finder_share).toBe(66);
    expect(item.locked_agent_share).toBe(50);
    expect(item.locked_platform_share).toBe(84);
  });

  it('legacy flat fixture re-prices a new item using the documented 33 / 25 / 42 allocation', async () => {
    await updateCategory(CATEGORY, 100, 33, 25, 42, true);

    const stored = await db.getCategory(CATEGORY);
    expect(stored?.total_fee).toBe(100);
    expect(resolveCategoryPricingMode(stored)).toBe(PRICING_MODE_FLAT_ADMIN_OVERRIDE);

    const { item } = await reportItem(CATEGORY);
    expect(item.locked_total_fee, 'the flat change must control the new item price').toBe(100);
    expect(item.locked_finder_share).toBe(33);
    expect(item.locked_agent_share).toBe(25);
    expect(item.locked_platform_share).toBe(42);
  });

  it('the payment session for a claim on that item is created for the locked 100, and no client amount can change it', async () => {
    const { item } = await reportItem(CATEGORY);
    const claimId = `TEST-PRICE-CLAIM-${RUN}-1`;
    await db.createClaim({
      id: claimId,
      item_id: item.id,
      owner_phone: OWNER_PHONE,
      security_answers: { lastDigits: '0000', colour: 'black', lostDetails: 'pricing-authority fixture' },
      verification_tier: 1,
      status: 'pending_payment',
      owner_id_proof_url: null,
      payment_reference: null,
      owner_identifying_details: null,
    } as any);

    // `amount` is deliberately included to prove the route ignores it: the client
    // cannot name its own price, and the figure it names is nowhere in the result.
    const r = await http(`/api/claims/${claimId}/payment-session`, {
      phone: OWNER_PHONE,
      amount: 9999,
      total_fee: 9999,
    });
    expect(r.status, `payment-session failed: ${r.text}`).toBe(200);
    expect(r.json?.paymentSession?.amount).toBe(100);

    const sessionId = String(r.json?.paymentSession?.id || '');
    expect(sessionId).toBeTruthy();
    const persisted = await db.getPaymentSessionById(sessionId);
    expect(persisted?.amount, 'the STORED payment session amount is the locked 100').toBe(100);
    expect(persisted?.claim_id).toBe(claimId);
    // Generated session identifiers are opaque and may coincidentally contain
    // the caller's attempted amount. Assert the actual persisted price field
    // and absence of client-controlled pricing fields instead.
    expect(persisted).not.toHaveProperty('total_fee');
    expect(persisted).not.toHaveProperty('client_amount');
  });
});

// ===========================================================================
// TEST 2 — MODE 2 stays MODE 2: editing a flat field is NOT a mode switch
// ===========================================================================
describe('TEST 2 — ENGINE mode remains ENGINE mode (the Recovery Fee Engine is not destroyed)', () => {
  const CATEGORY = `TEST-PRICE-ENGINE-${RUN}`;

  it('changing only the flat total_fee leaves the category in MODE 2 and the engine pricing intact', async () => {
    await createCategory(CATEGORY, 200, 50, 70, 80, false);
    expect(resolveCategoryPricingMode(await db.getCategory(CATEGORY))).toBe(PRICING_MODE_RECOVERY_FEE_ENGINE);

    // The admin edits ONLY the flat pricing values (200 -> 100) and does NOT
    // switch mode. Editing a flat field must never turn an engine category into
    // a flat-override one.
    await updateCategory(CATEGORY, 100, 25, 35, 40, false);

    const stored = await db.getCategory(CATEGORY);
    expect(stored?.is_admin_modified, 'an engine category must not be flipped to flat mode').toBe(false);
    expect(stored?.total_fee, 'the flat value is still stored').toBe(100);
    expect(stored?.base_fee, 'the engine configuration is untouched').toBe(200);
    expect(resolveCategoryPricingMode(stored)).toBe(PRICING_MODE_RECOVERY_FEE_ENGINE);

    // Documented MODE 2 behaviour: the ENGINE prices the new item (200 + 0 + 0)
    // and the flat 100 is not what it locks.
    const { item } = await reportItem(CATEGORY);
    expect(item.locked_total_fee, 'the engine still prices new items in MODE 2').toBe(200);
    expect(item.locked_finder_share).toBe(66);
    expect(item.locked_agent_share).toBe(50);
    expect(item.locked_platform_share).toBe(84);
  });

  it('an engine-only edit also leaves the mode alone, and the new engine fee prices new items', async () => {
    await db.updateCategory(CATEGORY, {
      name_en: `Pricing Authority ${CATEGORY}`,
      name_sw: `Mamlaka ya Bei ${CATEGORY}`,
      total_fee: 100,
      finder_share: 25,
      agent_share: 35,
      platform_share: 40,
      is_sensitive_document: false,
      is_admin_modified: false,
      base_fee: 300, // engine configuration change, not a flat-price change
    });
    expect((await db.getCategory(CATEGORY))?.is_admin_modified).toBe(false);

    const { item } = await reportItem(CATEGORY);
    expect(item.locked_total_fee, 'the new engine base fee prices new items').toBe(300);
  });
});

// ===========================================================================
// TEST 3 — an existing item's locked fee is immutable
// ===========================================================================
describe('TEST 3 — a category re-price never rewrites an existing item', () => {
  const CATEGORY = `TEST-PRICE-IMMUTABLE-${RUN}`;

  it('an item reported at 200 keeps 200 after the category drops to 100', async () => {
    await createCategory(CATEGORY, 200, 50, 70, 80, true);
    const { item: first } = await reportItem(CATEGORY);
    expect(first.locked_total_fee).toBe(200);

    await updateCategory(CATEGORY, 100, 25, 35, 40, true);

    // Re-read the ORIGINAL item: it must still be exactly what it locked.
    const reread = await db.getItem(first.id);
    expect(reread?.locked_total_fee, 'history must not be recalculated').toBe(200);
    expect(reread?.locked_finder_share).toBe(50);
    expect(reread?.locked_agent_share).toBe(70);
    expect(reread?.locked_platform_share).toBe(80);

    // ...while a NEW item reported after the change uses the new flat price.
    const { item: second } = await reportItem(CATEGORY);
    expect(second.id).not.toBe(first.id);
    expect(second.locked_total_fee).toBe(100);
    expect(second.locked_finder_share).toBe(25);
    expect(second.locked_agent_share).toBe(35);
    expect(second.locked_platform_share).toBe(40);
  });
});

// ===========================================================================
// THE ADMIN CONTRACT — the server states the mode and refuses ambiguity
// ===========================================================================
// PUT /api/admin/categories/:id is still inline in server.ts (it boots the
// listener at import time), so it cannot be mounted. These are the same
// source-level assertions the repo already uses for that route (see
// categoryArchitectureBatch1/2.test.ts), pinning exactly what this batch added.
const putRouteBody = (() => {
  const start = SERVER_RAW.indexOf("app.put('/api/admin/categories/:id'");
  expect(start, 'PUT /api/admin/categories/:id not found in server.ts').toBeGreaterThan(-1);
  const rest = SERVER_RAW.slice(start);
  const next = rest.slice(1).search(/\n {2}app\.[a-z]+\(/);
  const body = next === -1 ? rest : rest.slice(0, next + 1);
  return body.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
})();

describe('category administration enforces one server-authoritative pricing model', () => {
  it('derives the documented split on the server and persists the unified fee engine mode', () => {
    expect(putRouteBody).toContain('calculateCategoryPayoutSplit(total)');
    expect(putRouteBody).toContain('finder_share: payoutSplit.finderShare');
    expect(putRouteBody).toContain('agent_share: payoutSplit.agentShare');
    expect(putRouteBody).toContain('platform_share: payoutSplit.platformShare');
    expect(putRouteBody).toContain('is_admin_modified: false');
    expect(putRouteBody).toContain('persisted.is_admin_modified !== false');
  });

  it('validates and persists the Admin-adjustable replacement ceiling', () => {
    expect(putRouteBody).toContain("parseCategoryNumber(ceiling_percent, 'ceiling_percent', { min: 0, max: 100 })");
    expect(putRouteBody).toContain('parsedCeiling.ok');
    expect(putRouteBody).toContain('existing.ceiling_percent ?? 10');
    expect(putRouteBody).toContain('ceiling_percent: ceilingPercent');
    expect(putRouteBody).toContain('replacement_value_reference: replacementValueReference');
  });

  it('requires a positive customer fee and verifies the persisted server price', () => {
    expect(putRouteBody).toContain("parseCategoryNumber(total_fee, 'total_fee', { min: 0 })");
    expect(putRouteBody).toContain('(parsedTotal.value ?? 0) <= 0');
    expect(putRouteBody).toContain('resolveItemLockedPricing(persisted, null)');
    expect(putRouteBody).toContain('authoritativePricing,');
  });

  it('records the allocation and exact new-item amounts in the audit entry', () => {
    expect(putRouteBody).toContain('payout_policy=33/25/42');
    expect(putRouteBody).toContain('new_item_locks_total_fee=${authoritativePricing.totalFee}');
    expect(putRouteBody).toContain('new_item_locks_finder=${authoritativePricing.finderShare}');
    expect(putRouteBody).toContain('new_item_locks_agent=${authoritativePricing.agentShare}');
    expect(putRouteBody).toContain('new_item_locks_platform=${authoritativePricing.platformShare}');
  });
});

describe('the Admin category editor uses one amount and automatic allocation', () => {
  it('shows one customer amount and fixed percentage shares', () => {
    expect(ADMIN_VIEW).toContain('label="Customer recovery fee (KES)"');
    expect(ADMIN_VIEW).toContain('Finder · 33%');
    expect(ADMIN_VIEW).toContain('Agent · 25%');
    expect(ADMIN_VIEW).toContain('Platform · 42%');
    expect(ADMIN_VIEW).toContain('calculateCategoryPayoutSplit');
  });

  it('sends derived shares and the fixed percentages, never manual payout amounts', () => {
    expect(ADMIN_VIEW).toContain('finder_share: payoutSplit.finderShare');
    expect(ADMIN_VIEW).toContain('agent_share: payoutSplit.agentShare');
    expect(ADMIN_VIEW).toContain('platform_share: payoutSplit.platformShare');
    expect(ADMIN_VIEW).toContain('is_admin_modified: false');
    expect(ADMIN_VIEW).not.toContain('Use flat fee override');
  });
});

// ===========================================================================
// THE CATEGORY / PRICE AUTHORITY BOUNDARIES — Finder and Agent cannot price
// ===========================================================================
describe('the category verification workflow keeps pricing on the Admin side', () => {
  it('does not expose category fee or payout fields through the public category API DTO', () => {
    for (const field of [
      'total_fee', 'finder_share', 'agent_share', 'platform_share',
      'base_fee', 'complexity_fee', 'delay_fee', 'ceiling_percent',
      'finder_pct', 'agent_pct', 'platform_pct', 'finder_reward_cap', 'replacement_value_reference', 'pricing_policy_version',
    ]) {
      expect(PUBLIC_CATEGORY_VIEW, `${field} must not appear in the public category DTO`).not.toContain(`${field}:`);
    }
  });

  it('uses a strict Agent queue projection that omits all price and declared-value fields', () => {
    expect(AGENT_OPS).toContain('const toAgentOperationalItem = (item: any) => toAgentQueueItemView(item, categoryNames)');
    expect(AGENT_OPS).toContain('pendingDropoffs: items.filter(i => i.status === \'awaiting_dropoff\').map(toAgentOperationalItem)');
    expect(AGENT_OPS).toContain('...toAgentOperationalItem(item)');
    for (const field of ['locked_total_fee', 'locked_finder_share', 'locked_agent_share', 'locked_platform_share', 'declared_value', 'fee_ceiling_applied']) {
      expect(AGENT_QUEUE_VIEW).not.toContain(field);
      expect(AGENT_QUEUE_UI).not.toContain(field);
    }
  });

  it('shows the verified category and exact server-locked fee before the claimant confirms an M-Pesa prompt', () => {
    expect(OWNER_VIEW).toContain('Review Admin-set recovery fee');
    expect(OWNER_VIEW).toContain('Confirm KES');
    expect(OWNER_VIEW).toContain('paymentPreviewReady');
    expect(OWNER_VIEW).toContain('You will see the exact Admin-configured recovery fee before any M-Pesa payment prompt is sent.');
    const preview = OWNER_VIEW.indexOf('setPaymentPreviewReady(true);');
    const initiate = OWNER_VIEW.indexOf('payment-session/\u0024{paymentSessionId}/initiate');
    expect(preview).toBeGreaterThan(-1);
    expect(initiate).toBeGreaterThan(preview);
  });

  it('never falls back to the current category price when an existing item price lock is invalid', () => {
    expect(CLAIM_PAYMENTS).toContain('const hasLockedFee = item?.locked_total_fee !== undefined && item?.locked_total_fee !== null');
    expect(CLAIM_PAYMENTS).toContain('return Number.isFinite(lockedFee) && lockedFee > 0 ? lockedFee : 0');
    expect(CLAIM_PAYMENTS).toContain('if (!Number.isFinite(resolvedFee) || resolvedFee <= 0)');
    expect(CLAIM_PAYMENTS).toContain('This item does not have a valid Admin-configured recovery price.');
  });

  it('refuses social publication unless the item has an Agent-verified category and locked positive price', () => {
    expect(SOCIAL_SERVICE).toContain('!item.verified_category_id');
    expect(SOCIAL_SERVICE).toContain('Number(item.locked_total_fee) <= 0');
    expect(SOCIAL_SERVICE).toContain('Admin-configured recovery price is missing');
  });
});

