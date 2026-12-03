import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

const root = path.resolve(__dirname, '../..');
const read = (rel: string) => fs.readFileSync(path.resolve(root, rel), 'utf8');
const server = read('src/server.ts');
const database = read('src/db/database.ts');
const admin = read('src/components/AdminView.tsx');
const social = read('src/services/social.ts');
const claimStatus = read('src/components/claimStatus.ts');
const agentHub = read('src/components/agent/AgentHub.tsx');
const policy = read('src/config/settlementPolicy.ts');

const between = (source: string, start: string, end: string) => {
  const a = source.indexOf(start);
  const b = a < 0 ? -1 : source.indexOf(end, a + start.length);
  return a < 0 || b < 0 ? '' : source.slice(a, b);
};
const approval = between(database, 'public async approveSettlement(', 'public async getClaimsEligibleForSettlementReview(');
const sweep = between(server, 'export async function releaseDueSettlements', '// Social-media emergency stop:');
const dashboardRows = between(admin, 'dashboardData.pendingSettlements.map(', 'Recent ledger transactions');
const reunited = between(social, 'async broadcastItemReunited(', '\n};');

describe('30-minute automatically approved settlement', () => {
  it('uses the fixed 30-minute review window and a one-minute executor cadence', () => {
    expect(policy).toContain('SETTLEMENT_DISPUTE_WINDOW_MS = SETTLEMENT_REVIEW_WINDOW_MINUTES * 60 * 1000');
    expect(policy).toContain('SETTLEMENT_AUTO_APPROVAL_ENABLED');
    expect(policy).toContain('SETTLEMENT_SWEEP_INTERVAL_MS = 60 * 1000');
    expect(server).toContain('setInterval(releaseDueSettlements, SETTLEMENT_SWEEP_INTERVAL_MS)');
  });

  it('allows Admin approval as soon as handover has a real settle_at, without making a payout call', () => {
    expect(approval).toContain('eq(claimsTable.status, "pending_settlement")');
    expect(approval).toContain('isNull(claimsTable.settlement_approved_at)');
    expect(approval).toContain('isNotNull(claimsTable.settle_at)');
    expect(approval).not.toContain('lte(claimsTable.settle_at');
    expect(dashboardRows).toContain('Record early approval (optional)');
    expect(dashboardRows).toContain('Settlement approval is recorded');
    expect(dashboardRows).toContain('settlementReviewWindowMinutes');
  });

  it('requires a due pending claim for system approval and keeps the release CAS guarded', () => {
    expect(policy).toContain("claim?.status === 'pending_settlement'");
    expect(policy).toContain('isAutomaticApprovalCandidate');
    expect(sweep).toContain('db.autoApproveSettlement(claim.id)');
    expect(sweep).toContain('isAutomaticSettlementCandidate(claim, Date.now())');
  });

  it('acquires the existing database release CAS before the guarded executor', () => {
    expect(sweep).toContain('db.attemptSettlementRelease(claim.id)');
    expect(sweep).toContain('executeClaimSettlement(claim.id, \'SYSTEM\')');
    expect(sweep.indexOf('db.attemptSettlementRelease(claim.id)'))
      .toBeLessThan(sweep.indexOf('executeClaimSettlement(claim.id, \'SYSTEM\')'));
  });

  it('never automatically resubmits provider outcomes or legacy payout rows', () => {
    expect(sweep).toContain('payoutRows.length !== 2');
    expect(sweep).toContain("row.payout_outcome !== 'not_submitted'");
    expect(sweep).toContain('no automatic resubmission was attempted');
  });

  it('projects releasing claims and explains the same lifecycle to Admin, Agent and Claimant', () => {
    expect(server).toContain("c.status === 'pending_settlement' || c.status === 'releasing'");
    expect(server).toContain('claimStatus: c.status');
    expect(dashboardRows).toContain("ps.claimStatus === 'releasing'");
    expect(claimStatus).toContain('30-minute review period');
    expect(agentHub).toContain('automatically approves eligible settlements after the review period');
  });

  it('closes the found listing and queues/retries reunited notices only on Facebook for Admin approval', () => {
    expect(reunited).toContain('takedownItemPublications');
    expect(reunited).toContain("claimSocialPublicationSlot(item.id, 'facebook', 'reunited_notice')");
    expect(reunited).toContain("this._runOrRetryPost(item.id, 'facebook', 'reunited_notice'");
    expect(reunited).not.toContain('postToTelegram(');
    expect(reunited).not.toContain('postToTwitter(');
    expect(reunited).toContain('Admin approval');
  });
});
