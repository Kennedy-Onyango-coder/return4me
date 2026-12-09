import { describe, expect, it } from 'vitest';
import fs from 'fs';
import path from 'path';

const root = path.resolve(import.meta.dirname, '..', '..');
const read = (file: string) => fs.readFileSync(path.join(root, file), 'utf8');

const frame = read('src/components/admin/shared/AdminTableFrame.tsx');
const tables = [
  ['Claims', 'src/components/admin/claims/ClaimsTable.tsx', 'Claims table'],
  ['Audit log', 'src/components/admin/audit/AuditLogWindowTable.tsx', 'Audit entries'],
  ['Notification outbox', 'src/components/admin/notifications/NotificationOutboxTable.tsx', 'Notification delivery failures'],
  ['Payout reconciliation', 'src/components/admin/payouts/PayoutReconciliationTable.tsx', 'Unresolved payouts table'],
  ['Payment webhooks', 'src/components/admin/payments/AdminWebhookDeliveriesPanel.tsx', 'Payment webhook deliveries'],
] as const;

describe('Admin workspace table foundation', () => {
  it('provides one keyboard-reachable, named, responsive frame with visible focus', () => {
    expect(frame).toContain('r4m-scroll-x');
    expect(frame).toContain('min-w-0');
    expect(frame).toContain('role="region"');
    expect(frame).toContain('aria-label={label}');
    expect(frame).toContain('tabIndex={0}');
    expect(frame).toContain('focus-visible:outline');
    expect(frame).not.toMatch(/fetch\s*\(|axios\.|\.post\(|\.patch\(|\.delete\(/);
  });

  it.each(tables)('%s uses the shared frame and retains native table semantics', (_name, file, label) => {
    const source = read(file);
    expect(source).toContain("from '../shared/AdminTableFrame'");
    // STEP 13 (Group H item 12): the ported outbox board takes its region label as a
    // prop, because the panel paints a more specific name for the same table. The
    // requirement is unchanged - the frame is named, not anonymous.
    const expectedFrame = _name === 'Notification outbox'
      ? '<AdminTableFrame label={regionLabel}>'
      : `<AdminTableFrame label="${label}">`;
    expect(source).toContain(expectedFrame);
    expect(source).toContain('</AdminTableFrame>');
    expect(source).toContain('<table');
    expect(source).toContain('<thead');
    expect(source).toContain('<tbody');
    expect(source).toContain('scope="col"');
  });

  it('keeps dense data readable without dropping columns on narrow screens', () => {
    expect(read('src/components/admin/claims/ClaimsTable.tsx')).toContain('min-w-[54rem]');
    expect(read('src/components/admin/audit/AuditLogWindowTable.tsx')).toContain('min-w-[760px]');
    // STEP 13 (Group H item 12): the outbox board is the drawn six-column table in a
    // 736px card, so its floor is the same 44rem the other ported boards use - wide
    // enough for every drawn column to keep its word, narrow enough that the desktop
    // card never scrolls.
    expect(read('src/components/admin/notifications/NotificationOutboxTable.tsx')).toContain('min-w-[44rem]');
    // The webhooks board's floor is MEASURED, not nominal. It used to be 980px,
    // which is a desktop width: inside the drawn 736px card it forced the frame to
    // scroll sideways on a desktop that had room for all six columns, and the
    // Diagnostic column sat behind a scrollbar nobody looks for. The board now has
    // a fixed layout with six measured shares, and 45rem (720px) is the width at
    // which every drawn word - `signature_mismatch`, `AUTHENTICATION`,
    // `Authenticated` - still fits its own column whole. That is narrower than the
    // desktop card, so the card never scrolls; a phone gets a 720px table inside a
    // 356px frame and scrolls it, which is what this rule is for.
    expect(read('src/components/admin/payments/AdminWebhookDeliveriesPanel.tsx')).toContain('min-w-[45rem]');
    expect(read('src/components/admin/payouts/PayoutReconciliationTable.tsx')).toContain('min-w-[760px]');
  });

  it('does not add financial, notification, claim or webhook mutation paths', () => {
    const webhook = read('src/components/admin/payments/AdminWebhookDeliveriesPanel.tsx');
    const claims = read('src/components/admin/claims/ClaimsTable.tsx');
    const payouts = read('src/components/admin/payouts/PayoutReconciliationTable.tsx');
    expect(webhook).not.toMatch(/fetch\([^)]*,\s*\{[^}]*method\s*:/s);
    expect(claims).not.toMatch(/on(?:Approve|Reject|Refund|Settle)|\/api\/admin\/(?:claims\/.*(?:approve|reject|refund|settle))/i);
    expect(payouts).toContain('onClick={() => onManualVerify(row)}');
    expect(payouts).toContain("{'Manual verification'}");
    expect(payouts).toContain('onClick={() => onManualVerify(row)}');
    expect(payouts).toContain("{'Manual verification'}");
    expect(payouts).not.toContain('fetch(');
    expect(payouts).not.toContain('axios.');
    expect(payouts).not.toContain("method: 'POST'");
    expect(payouts).not.toContain('/api/');
    // Ignore explanatory comments: safety assertions must inspect executable/rendered code,
    // not prose that documents controls which are intentionally absent.
    const payoutCode = payouts.replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, '');
    expect(payoutCode).not.toMatch(/resubmit|re-?send|refund|mark as paid|retry payout/i);
  });
});
