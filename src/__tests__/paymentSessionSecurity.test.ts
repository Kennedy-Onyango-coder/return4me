import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

// Security tests for the server-controlled payment session (eCitizen-style
// flow). Static source-audit tests (pattern of paymentAuthGate.test.ts).
const serverTs = fs.readFileSync(path.resolve(__dirname, '../server.ts'), 'utf8');

// P2-A3.2: the eight claim payment/status handlers moved verbatim into
// routes/claimPayments.ts (so an HTTP integration test can mount them without
// importing server.ts, which boots its listener at import time). Route lookups
// below search the new owner FIRST and fall back to server.ts, so an assertion
// still fails if a handler disappeared from BOTH. No assertion weakened.
const CLAIM_PAYMENTS_TS = fs.readFileSync(path.resolve(__dirname, '../routes/claimPayments.ts'), 'utf8');

function routeBody(marker: string): string {
  const idx = CLAIM_PAYMENTS_TS.indexOf(marker) >= 0 ? CLAIM_PAYMENTS_TS.indexOf(marker) : serverTs.indexOf(marker);
  expect(idx, `marker not found: ${marker}`).toBeGreaterThan(-1);
  const src = CLAIM_PAYMENTS_TS.indexOf(marker) >= 0 ? CLAIM_PAYMENTS_TS : serverTs;
  const after = src.slice(idx);
  const nextRoute = after.indexOf("\n  app.", 10);
  const end = nextRoute > -1 ? idx + nextRoute : idx + 12000;
  return src.slice(idx, end);
}

describe('payment session: creation endpoint', () => {
  it('is rate-limited alongside other claim-ID-guessable routes', () => {
    expect(CLAIM_PAYMENTS_TS).toMatch(/app\.post\('\/api\/claims\/:id\/payment-session',\s*claimGuessLimiter,/);
  });

  it('still requires ownership proof: the claim owner phone must match', () => {
    const b = routeBody("app.post('/api/claims/:id/payment-session', claimGuessLimiter");
    expect(b).toMatch(/toE164Kenyan\(String\(phone\)\.replace/);
    expect(b).toMatch(/normalizedInput !== normalizedOwner/);
    expect(b).toMatch(/normalizedOwner = toE164Kenyan\(String\(claim\.owner_phone/);
  });

  it('accepts a payer M-Pesa number different from owner_phone and validates it', () => {
    const b = routeBody("app.post('/api/claims/:id/payment-session', claimGuessLimiter");
    expect(b).toMatch(/payerPhone/);
    expect(b).toMatch(/candidate = toE164Kenyan\(String\(payerPhone\)/);
    expect(b).toMatch(/\/\^\\\+254\\d\{9\}\$\/\.test\(candidate\)/);
    expect(b).toMatch(/let normalizedPayer = normalizedOwner/);
  });

  it('computes the authoritative amount server-side, never from the client body', () => {
    const b = routeBody("app.post('/api/claims/:id/payment-session', claimGuessLimiter");
    expect(b).toMatch(/resolveAuthoritativePaymentFee\(item, category\)/);
    expect(b).not.toMatch(/req\.body\.amount/);
    expect(b).toMatch(/const \{ phone, payerPhone \} = req\.body;/);
  });

  it('does not reuse an active payment session for a different payer number', () => {
    const b = routeBody("app.post('/api/claims/:id/payment-session', claimGuessLimiter");
    expect(b).toContain('activePayer !== normalizedPayer');
    expect(b).toContain("activeSession.status === 'created'");
    expect(b).toContain('await db.expirePaymentSession(activeSession.id)');
    expect(b).toContain('return res.status(409)');
    expect(b).toContain('different M-Pesa number');
  });

  it('keeps the locked item fee authoritative over later category price changes', () => {
    const b = routeBody("app.post('/api/claims/:id/payment-session', claimGuessLimiter");
    // The resolver is a module-level helper immediately before the route,
    // therefore assert against the complete route module, not the sliced handler.
    expect(CLAIM_PAYMENTS_TS).toContain('function resolveAuthoritativePaymentFee(item: any, category: any): number');
    expect(CLAIM_PAYMENTS_TS).toContain('const hasLockedFee = item?.locked_total_fee !== undefined && item?.locked_total_fee !== null');
    expect(CLAIM_PAYMENTS_TS).toContain('return Number.isFinite(lockedFee) && lockedFee > 0 ? lockedFee : 0');
    expect(CLAIM_PAYMENTS_TS).toContain('const configuredFee = Number(category?.total_fee)');
    expect(b).toContain('const resolvedFee = resolveAuthoritativePaymentFee(item, category)');
    expect(b).not.toContain('req.body.amount');
  });
});

describe('payment session: initiation endpoint', () => {
  it('requires the ownership token, so an unauthorized caller cannot push a real STK', () => {
    const b = routeBody("app.post('/api/claims/:id/payment-session/:sessionId/initiate'");
    expect(b).toMatch(/paymentAuthToken/);
    expect(b).toMatch(/getClaimPaymentAuthToken/);
    expect(b).toMatch(/timingSafeEqualHex/);
  });

  it('enforces claim isolation: a session opened for another claim cannot be used', () => {
    const b = routeBody("app.post('/api/claims/:id/payment-session/:sessionId/initiate'");
    expect(b).toMatch(/session\.claim_id !== claimId/);
    expect(b).toMatch(/403/);
  });

  it('rejects an expired session server-side', () => {
    const b = routeBody("app.post('/api/claims/:id/payment-session/:sessionId/initiate'");
    expect(b).toMatch(/session\.expires_at/);
    expect(b).toMatch(/410/);
  });

  it('is idempotent via a CAS reservation: a lost race must not push a second STK', () => {
    const b = routeBody("app.post('/api/claims/:id/payment-session/:sessionId/initiate'");
    expect(b).toMatch(/reservePaymentSession\(sessionId/);
    expect(b).toMatch(/alreadyInitiated: true/);
  });

  it('does NOT confirm the payment during initiation', () => {
    const b = routeBody("app.post('/api/claims/:id/payment-session/:sessionId/initiate'");
    expect(b).not.toMatch(/escrow_held/);
    expect(b).toMatch(/finalizePaymentSessionInitiated/);
    expect(b).toMatch(/triggerMpesaStkPush/);
  });
});

describe('payment session: webhook confirmation', () => {
  const fnStart = serverTs.indexOf('const session = await db.getPaymentSessionByProviderInvoice(invoiceId);');
  // GATE C / C1: this was `serverTs.slice(fnStart, fnStart + 12000)`, a guess at
  // how long the confirmation path happens to be. Adding a refusal comment to the
  // path pushed the session CAS past that budget and turned CORRECT code red.
  // The boundary is now STRUCTURAL: the block runs from the session resolution to
  // the `registerWebhookRoutes` composition that follows the function, so a
  // comment can never move the goalposts again (the same de-brittling this repo
  // already documents in paymentProviderContract.test.ts).
  const fnEnd = serverTs.indexOf('registerWebhookRoutes(app, {', fnStart);
  const body = fnStart > -1 && fnEnd > fnStart ? serverTs.slice(fnStart, fnEnd) : '';

  it('resolves the provider invoice to its payment session', () => {
    expect(fnStart).toBeGreaterThan(-1);
  });

  it('refuses a cross-claim confirmation (invoice bound to another claim)', () => {
    expect(body).toMatch(/session\.claim_id !== claimId/);
    expect(body).toMatch(/WEBHOOK_CROSS_CLAIM_REFUSED/);
  });

  it('reconciles the confirmed amount against the session, not the client', () => {
    // P1 (B-1): this local was renamed sessionAmountRecon -> sessionRecon so the
    // 'unknown' result could be given its own provider-verification path. The
    // contract is unchanged and strictly stronger — a session amount that
    // cannot be reconciled now escalates to the provider rather than passing.
    expect(body).toMatch(/reconcileWebhookAmount\(confirmedAmount, session\.amount\)/);
    expect(body).toMatch(/sessionRecon === 'mismatch'/);
    expect(body).toMatch(/sessionRecon === 'unknown'/);
  });

  it('reconciles the claim fee as well as the session amount', () => {
    // P1 (B-1): `confirmedAmount` -> `authoritativeAmount` so the same variable
    // can hold either the callback's value or the provider-confirmed one after
    // the escalation above. Both must be reconciled against the claim's fee.
    expect(body).toMatch(/const claimRecon = reconcileWebhookAmount\(authoritativeAmount, expectedFee\)/);
    expect(body).toMatch(/claimRecon === 'mismatch'/);
  });

  it('is idempotent: session CAS plus the claim-level escrow CAS', () => {
    expect(body).toMatch(/attemptPaymentSessionConfirm\(session\.id\)/);
    expect(body).toMatch(/attemptClaimEscrowHold\(claimId, invoiceId\)/);
  });

  it('P1: refuses to confirm the session until an unreconcilable amount is verified', () => {
    // The provider lookup must sit BETWEEN the session reconcile and the
    // session CAS, so a payment we could not verify never consumes the
    // session's single confirmation.
    const verifyIdx = body.indexOf('fetchAuthoritativeCollectionStatus');
    const confirmIdx = body.indexOf('attemptPaymentSessionConfirm');
    expect(verifyIdx).toBeGreaterThan(-1);
    expect(confirmIdx).toBeGreaterThan(-1);
    expect(verifyIdx).toBeLessThan(confirmIdx);
  });
});

describe('payment session: DB primitives are CAS-guarded', () => {
  const dbTs = fs.readFileSync(path.resolve(__dirname, '../db/database.ts'), 'utf8');


  it('reservePaymentSession only transitions from created (one winner)', () => {
    expect(dbTs).toMatch(/status: 'payment_initiated'/);
    expect(dbTs).toMatch(/eq\(paymentSessionsTable\.status, 'created'\)/);
  });

  it('attemptPaymentSessionConfirm transitions from pending OR locally-expired (idempotent, never from a terminal state)', () => {
    // A late provider-confirmed COMPLETE must still be honoured even if the local
    // STK session was already marked expired (config/paymentWindows.ts: the
    // session window is short; the CLAIM window is 24h). It is a single CAS, so a
    // duplicate webhook for an already-confirmed session is still a no-op.
    expect(dbTs).toMatch(/status: 'confirmed'/);
    expect(dbTs).toMatch(/'pending', 'expired'/);
  });

  it('finalizePaymentSessionInitiated records the provider invoice on the reserved state', () => {
    expect(dbTs).toMatch(/provider_invoice_id: providerInvoiceId/);
    expect(dbTs).toMatch(/status: 'pending'/);
  });
});