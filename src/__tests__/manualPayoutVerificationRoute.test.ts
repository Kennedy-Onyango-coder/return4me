import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

const source = fs.readFileSync(path.resolve(__dirname, '../../src/server.ts'), 'utf8');
const start = source.indexOf("'/api/admin/payout-reconciliation/:ledgerEntryId/manual-verify'");
const end = source.indexOf('// ============================================================\n  // AUDIT LOG WINDOW', start);
const route = source.slice(start, end);

describe('exceptional manual payout verification route', () => {
  it('is restricted to a current admin with the dedicated permission', () => {
    expect(route).toContain('authenticateJWT');
    expect(route).toContain('requireCurrentAdminSession');
    expect(route).toContain('requireAdminPermission(ADMIN_PERMISSIONS.CLAIMS_PAYOUT_MANUAL_VERIFY)');
    expect(route).toContain("req.user?.role !== 'admin'");
  });

  it('requires password reauthentication and an explicit IntaSend dashboard attestation', () => {
    expect(route).toContain('checkAdminPayoutReauthentication(req, body.password)');
    expect(route).toContain('body.confirmedInProviderDashboard !== true');
    expect(route).toContain("statusCode !== 'TS100'");
  });

  it('compares the provider tracking id, transaction, receipt, recipient, amount, currency and narrative', () => {
    for (const field of [
      '(row.provider_batch_id || \'\') !== providerBatchId',
      '(row.provider_file_id || \'\') !== providerFileId',
      'providerFileId: providerFileId || null',
      'row.provider_transaction_id !== providerTransactionId',
      'entry.provider_reference === providerReference',
      'normalizePayoutRecipientForEvidence(account) !== normalizePayoutRecipientForEvidence(row.phone_or_till)',
      'payoutAmountToCents(amount) !== payoutAmountToCents(row.amount)',
      "currency !== 'KES'",
      'narrative !== expectedNarrative',
    ]) expect(route).toContain(field);
  });

  it('rejects duplicate provider transaction or receipt references', () => {
    expect(route).toContain('entry.provider_transaction_id === providerTransactionId');
    expect(route).toContain('entry.provider_reference === providerReference');
  });

  it('uses the confirmable-ledger CAS with an atomic manual audit, and never calls a payout initiation method', () => {
    expect(route).toContain('isPayoutConfirmable(row)');
    expect(route).toContain('db.confirmPayoutVerified(row.id');
    expect(route).toContain("auditAction: 'ADMIN_PAYOUT_MANUAL_VERIFIED'");
    expect(route).not.toContain('triggerIntasendPayout');
    expect(route).not.toContain('triggerIntasendRefund');
    expect(route).not.toContain('executeClaimSettlement');
  });
});
