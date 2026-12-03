import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

// =============================================================================
// BATCH 3 — APPROVAL AND PAYOUT ARE SEPARATE, AND THE PAYOUT MUST BE THE
// APPROVED ONE.
// =============================================================================
// The pure rule is exhaustively unit-tested in
// config/__tests__/settlementAuthorizationSnapshot.test.ts and the persistence is
// covered by db/__tests__/settlementAuthorizationSnapshot.test.ts. This file
// pins the SEAMS and the SCHEMA PARITY, which a unit test cannot:
//
//   * the executor compares the approval snapshot with the claim's payout rows
//     BEFORE any durable pre-submission marker, and refuses through
//     abandonRelease();
//   * the approval write captures the snapshot inside the SAME transaction, only
//     after the approval CAS wins, and a snapshot that cannot be built aborts
//     the transaction (so no approval exists without one);
//   * all three schema declarations carry the same two columns.
//
// A future change that removes the comparison, moves it after the markers, or
// writes the approval without its snapshot fails here first.
// =============================================================================

const REPO_ROOT = path.resolve(__dirname, '../..');
const read = (relative: string) => fs.readFileSync(path.join(REPO_ROOT, relative), 'utf8');

const SERVER = read('src/server.ts');
const DATABASE = read('src/db/database.ts');
const DRIZZLE = read('src/db/schema.ts');
const SQL = read('sql/schema.sql');
const MIGRATIONS = read('src/db/index.ts');

const EXECUTOR = (() => {
  const start = SERVER.indexOf('async function executeClaimSettlement');
  expect(start, 'executeClaimSettlement must exist').toBeGreaterThan(-1);
  return SERVER.slice(start);
})();

const APPROVAL = (() => {
  const start = DATABASE.indexOf('public async approveSettlement(');
  expect(start, 'approveSettlement must exist').toBeGreaterThan(-1);
  const end = DATABASE.indexOf('public async autoApproveSettlement(', start);
  expect(end, 'the method after approveSettlement must exist').toBeGreaterThan(start);
  return DATABASE.slice(start, end);
})();

describe('the executor pays only what the approval covered', () => {
  it('compares the snapshot before any durable submission marker', () => {
    const compareAt = EXECUTOR.indexOf('compareSettlementAuthorization(');
    const markerAt = EXECUTOR.indexOf('await db.markPayoutSubmissionStarted(');
    expect(compareAt, 'the approval comparison must exist in the executor').toBeGreaterThan(-1);
    expect(markerAt, 'the pre-submission marker must exist').toBeGreaterThan(-1);
    expect(compareAt).toBeLessThan(markerAt);
  });

  it('refuses through abandonRelease() and records the refusal', () => {
    const compareAt = EXECUTOR.indexOf('compareSettlementAuthorization(');
    const refusal = EXECUTOR.slice(compareAt, compareAt + 2200);
    expect(refusal).toContain("'SETTLEMENT_AUTHORIZATION_MISMATCH'");
    expect(refusal).toContain('return await abandonRelease(');
    // A legacy approval is REPORTED, never silently treated as a match.
    expect(refusal).toContain("'SETTLEMENT_AUTHORIZATION_SNAPSHOT_MISSING'");
    expect(refusal).toContain("authorizationVerdict.code === 'legacy_approval'");
  });

  it('compares against every payout row of the claim, not only the outstanding ones', () => {
    const compareAt = EXECUTOR.indexOf('compareSettlementAuthorization(');
    const block = EXECUTOR.slice(compareAt, compareAt + 900);
    expect(block).toContain('claimLedgerRows');
    expect(block).toContain("row.type === 'finder_payout' || row.type === 'agent_payout'");
  });
});

describe('the approval write captures the snapshot transactionally', () => {
  it('permits approval during the review period but still requires a real handover deadline', () => {
    expect(APPROVAL).toContain('isNotNull(claimsTable.settle_at)');
    expect(APPROVAL).not.toContain('lte(claimsTable.settle_at');
    expect(APPROVAL).toContain('eq(claimsTable.status, "pending_settlement")');
  });

  it('writes both snapshot columns', () => {
    expect(APPROVAL).toContain('settlement_authorized_total:');
    expect(APPROVAL).toContain('settlement_authorized_ledger_ids:');
  });

  it('captures the snapshot only AFTER the approval CAS wins', () => {
    const cas = APPROVAL.indexOf('.update(claimsTable)');
    const ifWon = APPROVAL.indexOf('if (rows.length > 0) {');
    const build = APPROVAL.indexOf('buildSettlementAuthorizationSnapshot(');
    expect(cas).toBeGreaterThan(-1);
    expect(ifWon).toBeGreaterThan(cas);
    expect(build).toBeGreaterThan(ifWon);
  });

  it('aborts the transaction when the snapshot cannot be built', () => {
    const build = APPROVAL.indexOf('buildSettlementAuthorizationSnapshot(');
    const throwAt = APPROVAL.indexOf('throw new SettlementAuthorizationSnapshotUnreadable(');
    expect(throwAt).toBeGreaterThan(build);
    // ...and the catch turns that rollback into a refusal the route can report.
    expect(DATABASE).toContain("code: 'payout_ledger_unreadable'");
    expect(DATABASE).toContain('class SettlementAuthorizationSnapshotUnreadable extends Error');
  });
});

describe('automatic settlement approval is a separate deadline-guarded system decision', () => {
  const AUTO_APPROVAL = (() => {
    const start = DATABASE.indexOf('public async autoApproveSettlement(');
    expect(start, 'autoApproveSettlement must exist').toBeGreaterThan(-1);
    const end = DATABASE.indexOf('public async getClaimsEligibleForSettlementReview(', start);
    expect(end, 'the method after autoApproveSettlement must exist').toBeGreaterThan(start);
    return DATABASE.slice(start, end);
  })();

  it('requires a due pending claim with no existing approval in one conditional update', () => {
    expect(AUTO_APPROVAL).toContain('eq(claimsTable.status, "pending_settlement")');
    expect(AUTO_APPROVAL).toContain('isNull(claimsTable.settlement_approved_at)');
    expect(AUTO_APPROVAL).toContain('isNotNull(claimsTable.settle_at)');
    expect(AUTO_APPROVAL).toContain('lte(claimsTable.settle_at, approvedAt)');
    expect(AUTO_APPROVAL).toContain("'SYSTEM_AUTO_REVIEW_WINDOW'");
  });

  it('writes the exact two-leg snapshot and audit record in the same transaction', () => {
    expect(AUTO_APPROVAL).toContain('buildSettlementAuthorizationSnapshot(');
    expect(AUTO_APPROVAL).toContain('settlement_authorized_total:');
    expect(AUTO_APPROVAL).toContain('settlement_authorized_ledger_ids:');
    expect(AUTO_APPROVAL).toContain("'CLAIM_SETTLEMENT_AUTO_APPROVED'");
    expect(AUTO_APPROVAL).toContain('this.logAuditInTx(');
  });

  it('does not submit a provider payout from the approval method', () => {
    expect(AUTO_APPROVAL).not.toContain('triggerIntasendPayout(');
    expect(AUTO_APPROVAL).not.toContain('executeClaimSettlement(');
  });
});

describe('the snapshot columns are declared in all three schema sources', () => {
  it('drizzle schema', () => {
    expect(DRIZZLE).toContain('settlement_authorized_total: numeric(');
    expect(DRIZZLE).toContain('settlement_authorized_ledger_ids: text(');
  });

  it('bootstrap SQL', () => {
    expect(SQL).toContain('settlement_authorized_total NUMERIC(10, 2)');
    expect(SQL).toContain('settlement_authorized_ledger_ids TEXT');
  });

  it('idempotent incremental migration', () => {
    expect(MIGRATIONS).toContain(
      'ALTER TABLE claims ADD COLUMN IF NOT EXISTS settlement_authorized_total NUMERIC(10,2)',
    );
    expect(MIGRATIONS).toContain(
      'ALTER TABLE claims ADD COLUMN IF NOT EXISTS settlement_authorized_ledger_ids TEXT',
    );
  });
});
