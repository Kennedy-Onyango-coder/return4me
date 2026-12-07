import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  runAutomaticSettlementSweep,
  type AutomaticSettlementSweepPorts,
} from '../services/automaticSettlementExecutor';

const makeClaim = () => ({
  id: 'CLM-AUTO-1',
  item_id: 'ITEM-AUTO-1',
  status: 'pending_settlement',
  settle_at: new Date(Date.now() - 60_000).toISOString(),
  settlement_approved_at: null as string | null,
  settlement_approved_by: null as string | null,
  settlement_authorized_total: null,
  settlement_authorized_ledger_ids: null,
});

const item = {
  id: 'ITEM-AUTO-1',
  assigned_agent_id: 'AGENT-AUTO-1',
  category_id: 'CAT-AUTO-1',
  finder_phone: '254711111111',
  locked_finder_share: 100,
  locked_agent_share: 200,
  status: 'verified',
};
const agent = {
  id: 'AGENT-AUTO-1',
  mpesa_till_or_paybill: '254722222222',
  payout_method_type: 'Personal M-Pesa',
};
const category = {
  id: 'CAT-AUTO-1',
  finder_share: 100,
  agent_share: 200,
  platform_share: 42,
};
const payoutRows = () => [
  {
    id: 'LEDGER-FINDER-1',
    claim_id: 'CLM-AUTO-1',
    type: 'finder_payout',
    amount: 100,
    phone_or_till: '254711111111',
    status: 'pending',
    payout_outcome: 'not_submitted',
  },
  {
    id: 'LEDGER-AGENT-1',
    claim_id: 'CLM-AUTO-1',
    type: 'agent_payout',
    amount: 200,
    phone_or_till: '254722222222',
    status: 'pending',
    payout_outcome: 'not_submitted',
  },
];

function makePorts(overrides: Partial<AutomaticSettlementSweepPorts> = {}) {
  let currentClaim = makeClaim();
  let rows = payoutRows();
  const ports: AutomaticSettlementSweepPorts = {
    getDueClaims: vi.fn(async () => [currentClaim]),
    getItem: vi.fn(async () => item),
    getAgent: vi.fn(async () => agent),
    getCategory: vi.fn(async () => category),
    getLedgerEntriesForClaim: vi.fn(async () => rows),
    getClaim: vi.fn(async () => currentClaim),
    getPayoutsPaused: vi.fn(async () => false),
    getWalletRouting: vi.fn(() => ({ ok: true, code: 'ready' })),
    isPayoutSimulationRequired: vi.fn(() => false),
    isPayoutSimulationPermitted: vi.fn(() => false),
    isDisbursementWalletConfigured: vi.fn(() => true),
    approveSettlement: vi.fn(async (_id, actor) => {
      currentClaim = {
        ...currentClaim,
        settlement_approved_at: new Date().toISOString(),
        settlement_approved_by: actor,
      };
      return { ok: true, alreadyApproved: false, claim: currentClaim };
    }),
    attemptSettlementRelease: vi.fn(async () => true),
    logAudit: vi.fn(async () => {}),
    executeClaimSettlement: vi.fn(async () => ({ success: true, message: 'provider request accepted for reconciliation' })),
    getReleasingClaims: vi.fn(async () => []),
    logInfo: vi.fn(),
    logWarn: vi.fn(),
    logError: vi.fn(),
    ...overrides,
  };
  return {
    ports,
    get currentClaim() { return currentClaim; },
    set currentClaim(value) { currentClaim = value; },
    get rows() { return rows; },
    set rows(value) { rows = value; },
  };
}

describe('runAutomaticSettlementSweep — behavioural safety', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('system-approves a due, fully-ready claim and acquires the release CAS before execution', async () => {
    const fixture = makePorts();
    await runAutomaticSettlementSweep(fixture.ports);

    expect(fixture.ports.approveSettlement).toHaveBeenCalledWith(
      'CLM-AUTO-1',
      'SYSTEM_AUTO_REVIEW_WINDOW',
      expect.stringContaining('30 minutes'),
    );
    expect(fixture.ports.attemptSettlementRelease).toHaveBeenCalledOnce();
    expect(fixture.ports.executeClaimSettlement).toHaveBeenCalledOnce();
    expect(fixture.ports.logAudit).toHaveBeenCalledWith(
      'SYSTEM',
      'CLAIM_SETTLEMENT_AUTO_INITIATION_STARTED',
      expect.stringContaining('30 minutes'),
    );
  });

  it('does not approve or initiate when the item is on legal hold', async () => {
    const fixture = makePorts({
      getItem: vi.fn(async () => ({ ...item, status: 'legal_hold' })),
    });
    await runAutomaticSettlementSweep(fixture.ports);

    expect(fixture.ports.approveSettlement).not.toHaveBeenCalled();
    expect(fixture.ports.attemptSettlementRelease).not.toHaveBeenCalled();
    expect(fixture.ports.executeClaimSettlement).not.toHaveBeenCalled();
    expect(fixture.ports.logWarn).toHaveBeenCalledWith(
      expect.stringContaining('item_on_hold'),
    );
  });

  it('does not auto-approve when either payout row has unresolved provider history', async () => {
    const unresolved = payoutRows();
    unresolved[0].payout_outcome = 'unknown';
    const fixture = makePorts({
      getLedgerEntriesForClaim: vi.fn(async () => unresolved),
    });
    await runAutomaticSettlementSweep(fixture.ports);

    expect(fixture.ports.approveSettlement).not.toHaveBeenCalled();
    expect(fixture.ports.attemptSettlementRelease).not.toHaveBeenCalled();
    expect(fixture.ports.executeClaimSettlement).not.toHaveBeenCalled();
    expect(fixture.ports.logWarn).toHaveBeenCalledWith(
      expect.stringContaining('exactly two untouched payout legs'),
    );
  });

  it('does not require a system approval when an Admin already approved early', async () => {
    const fixture = makePorts();
    fixture.currentClaim = {
      ...fixture.currentClaim,
      settlement_approved_at: new Date().toISOString(),
      settlement_approved_by: 'admin-owner',
    };
    await runAutomaticSettlementSweep(fixture.ports);

    expect(fixture.ports.approveSettlement).not.toHaveBeenCalled();
    expect(fixture.ports.attemptSettlementRelease).toHaveBeenCalledOnce();
    expect(fixture.ports.executeClaimSettlement).toHaveBeenCalledOnce();
  });

  it('retains approval but does not acquire a release lock while payouts are paused', async () => {
    const getPayoutsPaused = vi.fn()
      .mockResolvedValueOnce(false)
      .mockResolvedValueOnce(true);
    const fixture = makePorts({ getPayoutsPaused });
    await runAutomaticSettlementSweep(fixture.ports);

    expect(fixture.ports.approveSettlement).toHaveBeenCalledOnce();
    expect(fixture.ports.attemptSettlementRelease).not.toHaveBeenCalled();
    expect(fixture.ports.executeClaimSettlement).not.toHaveBeenCalled();
    expect(fixture.ports.logWarn).toHaveBeenCalledWith(
      expect.stringContaining('Payouts are paused'),
    );
  });

  it('does not execute when the database release CAS is lost to another worker or a dispute', async () => {
    const fixture = makePorts({
      attemptSettlementRelease: vi.fn(async () => false),
    });
    await runAutomaticSettlementSweep(fixture.ports);

    expect(fixture.ports.approveSettlement).toHaveBeenCalledOnce();
    expect(fixture.ports.attemptSettlementRelease).toHaveBeenCalledOnce();
    expect(fixture.ports.executeClaimSettlement).not.toHaveBeenCalled();
  });

  it('never resubmits a provider-unknown leg on the next sweep', async () => {
    const fixture = makePorts({
      executeClaimSettlement: vi.fn(async () => ({
        success: false,
        reason_code: 'payout_outcome_unresolved',
        message: 'provider outcome unknown',
      })),
    });
    await runAutomaticSettlementSweep(fixture.ports);
    fixture.rows[0].payout_outcome = 'unknown';
    await runAutomaticSettlementSweep(fixture.ports);

    expect(fixture.ports.executeClaimSettlement).toHaveBeenCalledOnce();
    expect(fixture.ports.approveSettlement).toHaveBeenCalledOnce();
    expect(fixture.ports.logWarn).toHaveBeenCalledWith(
      expect.stringContaining('no automatic resubmission was attempted'),
    );
  });

  it('continues safely when an automatic approval CAS loses a race', async () => {
    const fixture = makePorts({
      approveSettlement: vi.fn(async () => ({
        ok: false,
        alreadyApproved: false,
        code: 'not_pending_settlement',
        claim: null,
      })),
    });
    await runAutomaticSettlementSweep(fixture.ports);

    expect(fixture.ports.attemptSettlementRelease).not.toHaveBeenCalled();
    expect(fixture.ports.executeClaimSettlement).not.toHaveBeenCalled();
    expect(fixture.ports.logWarn).toHaveBeenCalledWith(
      expect.stringContaining('automatic approval was not recorded'),
    );
  });

  it('handles an empty due queue without side effects', async () => {
    const fixture = makePorts({
      getDueClaims: vi.fn(async () => []),
    });
    await runAutomaticSettlementSweep(fixture.ports);

    expect(fixture.ports.approveSettlement).not.toHaveBeenCalled();
    expect(fixture.ports.attemptSettlementRelease).not.toHaveBeenCalled();
    expect(fixture.ports.executeClaimSettlement).not.toHaveBeenCalled();
  });
});
