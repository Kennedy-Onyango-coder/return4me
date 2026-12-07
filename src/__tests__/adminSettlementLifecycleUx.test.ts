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
const executor = read('src/services/automaticSettlementExecutor.ts');

const between = (source: string, start: string, end: string) => {
  const a = source.indexOf(start);
  const b = a < 0 ? -1 : source.indexOf(end, a + start.length);
  return a < 0 || b < 0 ? '' : source.slice(a, b);
};
const approval = between(database, 'public async approveSettlement(', 'public async getClaimsEligibleForSettlementReview(');
const sweep = between(executor, 'export async function runAutomaticSettlementSweep(', '\n}\n');
const dashboardRows = between(admin, 'dashboardData.pendingSettlements.map(', 'Recent ledger transactions');
const reunited = between(social, 'async broadcastItemReunited(', '\n};');

describe('30-minute automatic settlement approval and payout', () => {
  it('defaults to 30 minutes, supports a bounded future setting and runs every minute', () => {
    expect(policy).toContain('DEFAULT_SETTLEMENT_REVIEW_WINDOW_MINUTES = 30');
    expect(policy).toContain('RETURN4ME_SETTLEMENT_REVIEW_WINDOW_MINUTES');
    expect(policy).toContain('SETTLEMENT_SWEEP_INTERVAL_MS = 60 * 1000');
    expect(server).toContain('setInterval(releaseDueSettlements, SETTLEMENT_SWEEP_INTERVAL_MS)');
  });

  it('records automatic approval through the durable approval transaction with a due-time CAS', () => {
    expect(approval).toContain('eq(claimsTable.status, "pending_settlement")');
    expect(approval).toContain('isNull(claimsTable.settlement_approved_at)');
    expect(approval).toContain('isNotNull(claimsTable.settle_at)');
    expect(approval).toContain('lte(claimsTable.settle_at, approvedAt)');
    expect(approval).toContain("adminIdentifier === 'SYSTEM_AUTO_REVIEW_WINDOW'");
    expect(approval).toContain('CLAIM_SETTLEMENT_AUTO_APPROVED');
    expect(approval).toContain('buildSettlementAuthorizationSnapshot');
  });

  it('automatically approves due claims before selecting payout candidates', () => {
    expect(sweep).toContain('ports.approveSettlement(');
    expect(sweep).toContain("'SYSTEM_AUTO_REVIEW_WINDOW'");
    expect(sweep).toContain('isAutomaticSettlementCandidate(eligibleClaim, Date.now())');
    expect(sweep).toContain('no payout was initiated');
    expect(sweep).not.toContain('awaiting Admin approval');
  });

  it('acquires the existing database release CAS before the guarded executor', () => {
    expect(sweep).toContain('ports.attemptSettlementRelease(claim.id)');
    expect(sweep).toContain("ports.executeClaimSettlement(claim.id, 'SYSTEM')");
    expect(sweep.indexOf('ports.attemptSettlementRelease(claim.id)'))
      .toBeLessThan(sweep.indexOf("executeClaimSettlement(claim.id, 'SYSTEM')"));
  });

  it('never automatically resubmits provider outcomes or legacy payout rows', () => {
    expect(sweep).toContain('payoutRows.length !== 2');
    expect(sweep).toContain("row.payout_outcome !== 'not_submitted'");
    expect(sweep).toContain('no automatic resubmission was attempted');
  });

  it('keeps manual controls exceptional and explains automatic processing across dashboards', () => {
    expect(dashboardRows).toContain('Record manual approval');
    expect(dashboardRows).toContain('Manual payout recovery');
    expect(dashboardRows).toContain('No Admin action is required');
    expect(dashboardRows).toContain('automatically records approval and initiates eligible payouts');
    expect(claimStatus).toContain('configured review period');
    expect(agentHub).toContain('automatically approves and initiates eligible payouts');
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
