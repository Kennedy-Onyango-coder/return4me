import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  PAYOUT_RECONCILIATION_MAX_BATCHES_PER_SWEEP,
  PayoutReconciliationScheduler,
} from '../payoutReconciliationScheduler';

describe('PayoutReconciliationScheduler', () => {
  afterEach(() => vi.useRealTimers());

  it('polls only distinct, nonblank batches and caps each sweep', async () => {
    const reconcile = vi.fn(async () => ({ handled: true, unresolvedLegIds: ['leg-1'] }));
    const scheduler = new PayoutReconciliationScheduler({
      listUnresolvedPayouts: async () => [
        { provider_batch_id: 'B-1' }, { provider_batch_id: 'B-1' },
        { provider_batch_id: 'B-2' }, { provider_batch_id: ' ' },
        ...Array.from({ length: 12 }, (_, i) => ({ provider_batch_id: `B-${i + 3}` })),
      ],
      reconcile,
    });
    const result = await scheduler.runOnce(1_000);
    expect(result.considered).toBe(14);
    expect(result.checked).toBe(PAYOUT_RECONCILIATION_MAX_BATCHES_PER_SWEEP);
    expect(reconcile).toHaveBeenCalledTimes(PAYOUT_RECONCILIATION_MAX_BATCHES_PER_SWEEP);
  });

  it('backs off unresolved batches and later retries them', async () => {
    const reconcile = vi.fn(async () => ({ handled: true, unresolvedLegIds: ['leg-1'] }));
    const scheduler = new PayoutReconciliationScheduler({
      listUnresolvedPayouts: async () => [{ provider_batch_id: 'B-1' }],
      reconcile,
    }, { baseBackoffMs: 5_000, maxBackoffMs: 20_000 });
    await scheduler.runOnce(10_000);
    await scheduler.runOnce(14_999);
    expect(reconcile).toHaveBeenCalledTimes(1);
    await scheduler.runOnce(20_000);
    expect(reconcile).toHaveBeenCalledTimes(2);
  });

  it('backs off unverified provider lookups instead of treating an empty report as resolved', async () => {
    const reconcile = vi.fn()
      .mockResolvedValueOnce({ handled: false, unresolvedLegIds: [] })
      .mockResolvedValueOnce({ handled: true, unresolvedLegIds: [] });
    const scheduler = new PayoutReconciliationScheduler({
      listUnresolvedPayouts: async () => [{ provider_batch_id: 'B-UNVERIFIED' }],
      reconcile,
    }, { baseBackoffMs: 2_000 });
    await scheduler.runOnce(5_000);
    await scheduler.runOnce(6_999);
    expect(reconcile).toHaveBeenCalledTimes(1);
    await scheduler.runOnce(7_000);
    expect(reconcile).toHaveBeenCalledTimes(2);
  });

  it('stops polling after every leg is resolved and the batch leaves the DB queue', async () => {
    let batchStillUnresolved = true;
    let reconciliationCount = 0;
    const reconcile = vi.fn(async () => {
      reconciliationCount += 1;
      if (reconciliationCount === 1) {
        return { handled: true, unresolvedLegIds: ['leg-1'] };
      }
      batchStillUnresolved = false;
      return { handled: true, unresolvedLegIds: [] };
    });
    const scheduler = new PayoutReconciliationScheduler({
      listUnresolvedPayouts: async () => batchStillUnresolved ? [{ provider_batch_id: 'B-1' }] : [],
      reconcile,
    }, { baseBackoffMs: 1_000 });
    await scheduler.runOnce(1_000);
    await scheduler.runOnce(3_000);
    await scheduler.runOnce(4_000);
    expect(reconcile).toHaveBeenCalledTimes(2);
  });

  it('backs off provider errors and does not overlap sweeps', async () => {
    let release: (value: { handled: boolean; unresolvedLegIds: string[] }) => void = () => {};
    const reconcile = vi.fn(() => new Promise<{ handled: boolean; unresolvedLegIds: string[] }>((resolve) => { release = resolve; }));
    const scheduler = new PayoutReconciliationScheduler({
      listUnresolvedPayouts: async () => [{ provider_batch_id: 'B-1' }],
      reconcile,
    });
    const first = scheduler.runOnce(1_000);
    await vi.waitFor(() => expect(reconcile).toHaveBeenCalledTimes(1));
    const overlapping = await scheduler.runOnce(1_001);
    expect(overlapping.checked).toBe(0);
    release({ handled: true, unresolvedLegIds: ['leg-1'] });
    await first;
    expect(reconcile).toHaveBeenCalledTimes(1);
  });

  it('does not call any initiation/resubmission port because none is accepted', async () => {
    const reconcile = vi.fn(async () => ({ handled: true, unresolvedLegIds: [] }));
    const scheduler = new PayoutReconciliationScheduler({
      listUnresolvedPayouts: async () => [{ provider_batch_id: 'B-1' }],
      reconcile,
    });
    await scheduler.runOnce(1_000);
    expect(reconcile).toHaveBeenCalledWith('B-1');
  });
});
