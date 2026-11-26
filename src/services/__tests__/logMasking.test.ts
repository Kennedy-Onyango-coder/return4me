import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

// Regression test: two places logged a full, unmasked M-Pesa phone number
// to production logs — a direct violation of this codebase's own
// no-full-phone-numbers-in-logs rule (already followed correctly via
// maskPhoneForLog in auth.ts's SMS-send logs, the sweep job, and the
// payout-disbursement log two lines above the refund one that had been
// missed):
//
// 1. services/payments.ts triggerIntasendRefund logged the raw refund
//    payload, whose transactions[0].account is the recipient's phone.
// 2. server.ts's IntaSend webhook handler logged the entire raw callback
//    payload (JSON.stringify(payload, null, 2)) before signature
//    verification, and IntaSend collection callbacks carry the payer's
//    phone_number.

const paymentsTs = fs.readFileSync(path.resolve(__dirname, '../payments.ts'), 'utf8');
const serverTs = fs.readFileSync(path.resolve(__dirname, '../../server.ts'), 'utf8');
// P2-A3.3: the IntaSend webhook ROUTE moved verbatim to src/routes/webhooks.ts.
// The masking assertion below reads the route from its new owner; everything
// else in this file still concerns server.ts and services/payments.ts.
const webhooksTs = fs.readFileSync(path.resolve(__dirname, '../../routes/webhooks.ts'), 'utf8');

describe('phone numbers are masked before logging (payment paths)', () => {
  it('triggerIntasendRefund masks the account/phone before logging the payload', () => {
    const start = paymentsTs.indexOf('async triggerIntasendRefund');
    expect(start).toBeGreaterThan(-1);
    const nextMethod = paymentsTs.indexOf('\n  async ', start + 1);
    const body = paymentsTs.slice(start, nextMethod > start ? nextMethod : undefined);
    const logLine = body.match(/console\.log\('\[INTASEND REFUND\][\s\S]*?\);/);
    expect(logLine, 'refund disbursement log statement not found').not.toBeNull();
    expect(logLine![0]).toMatch(/maskPhoneForLog\(t\.account\)/);
    // Guard against a naive raw JSON.stringify(payload) regression.
    expect(logLine![0]).not.toMatch(/JSON\.stringify\(payload,/);
  });

  it('the IntaSend webhook handler does not log the raw unredacted callback payload', () => {
    // P2-A3.3: the webhook route moved verbatim to src/routes/webhooks.ts.
    // Both assertions are unchanged — the raw payload is still never logged and
    // the phone is still masked before anything is written.
    const start = webhooksTs.indexOf("app.post('/api/webhooks/intasend'");
    expect(start, 'webhook route not found in routes/webhooks.ts').toBeGreaterThan(-1);
    const body = webhooksTs.slice(start, start + 5000);
    expect(body).not.toMatch(/console\.log\('\[INTASEND WEBHOOK\] Received callback event:', JSON\.stringify\(payload,/);
    // Inspect the actual allow-listed log object rather than a fixed character
    // window that can be consumed by security comments above the object.
    const safePayload = body.match(/const logSafePayload = \{[\s\S]*?\n\s*\};/);
    expect(safePayload, 'allow-listed webhook log payload not found').not.toBeNull();
    expect(safePayload![0]).toMatch(/phone_number:\s*maskPhoneForLog\(payload\.phone_number\)/);
    expect(body).toMatch(/JSON\.stringify\(logSafePayload/);
  });
});
