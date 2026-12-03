/**
 * Bounded, read-only fallback polling for payout batches whose callbacks were
 * missed or delayed. This service ONLY asks for provider status; it has no
 * dependency on payout initiation, retry, approval, refund or settlement APIs.
 */
export const PAYOUT_RECONCILIATION_POLL_INTERVAL_MS = 5 * 60 * 1000;
export const PAYOUT_RECONCILIATION_MAX_BATCHES_PER_SWEEP = 10;
export const PAYOUT_RECONCILIATION_BASE_BACKOFF_MS = 5 * 60 * 1000;
export const PAYOUT_RECONCILIATION_MAX_BACKOFF_MS = 6 * 60 * 60 * 1000;

export interface PayoutReconciliationSchedulerPorts {
  listUnresolvedPayouts: () => Promise<Array<{ provider_batch_id?: string | null }>>;
  reconcile: (trackingId: string) => Promise<{ handled?: boolean; unresolvedLegIds?: string[] }>;
}

export interface PayoutReconciliationSweepResult {
  considered: number;
  checked: number;
  deferred: number;
  failed: number;
}

type ScheduleState = { failures: number; nextAt: number };

/**
 * In-process backoff prevents a provider outage or an unchanged pending batch
 * from being queried on every sweep. Calls are serial and capped per sweep.
 * Multiple instances may perform harmless duplicate status GETs; the ledger
 * confirmation CAS remains the cross-instance write guard.
 */
export class PayoutReconciliationScheduler {
  private readonly schedule = new Map<string, ScheduleState>();
  private running = false;
  private timer: ReturnType<typeof setInterval> | null = null;

  constructor(
    private readonly ports: PayoutReconciliationSchedulerPorts,
    private readonly options: {
      intervalMs?: number;
      maxBatchesPerSweep?: number;
      baseBackoffMs?: number;
      maxBackoffMs?: number;
      onError?: (error: unknown) => void;
    } = {},
  ) {}

  async runOnce(now = Date.now()): Promise<PayoutReconciliationSweepResult> {
    const result: PayoutReconciliationSweepResult = {
      considered: 0, checked: 0, deferred: 0, failed: 0,
    };
    if (this.running) return result;
    this.running = true;
    try {
      const rows = await this.ports.listUnresolvedPayouts();
      const ids = [...new Set(rows
        .map((row) => typeof row.provider_batch_id === 'string' ? row.provider_batch_id.trim() : '')
        .filter(Boolean))].sort();
      const activeIds = new Set(ids);
      for (const scheduledId of this.schedule.keys()) {
        if (!activeIds.has(scheduledId)) this.schedule.delete(scheduledId);
      }
      result.considered = ids.length;

      const due = ids.filter((id) => (this.schedule.get(id)?.nextAt ?? 0) <= now);
      result.deferred = ids.length - due.length;
      const limit = Math.max(1, this.options.maxBatchesPerSweep ?? PAYOUT_RECONCILIATION_MAX_BATCHES_PER_SWEEP);
      for (const trackingId of due.slice(0, limit)) {
        try {
          const outcome = await this.ports.reconcile(trackingId);
          result.checked += 1;
          if (outcome?.handled === true && Array.isArray(outcome.unresolvedLegIds) && outcome.unresolvedLegIds.length === 0) {
            this.schedule.delete(trackingId);
            continue;
          }
          this.deferWithBackoff(trackingId, now);
        } catch (error) {
          result.failed += 1;
          this.options.onError?.(error);
          this.deferWithBackoff(trackingId, now);
        }
      }
      result.deferred += Math.max(0, due.length - limit);
      return result;
    } finally {
      this.running = false;
    }
  }

  start(): void {
    if (this.timer) return;
    const interval = this.options.intervalMs ?? PAYOUT_RECONCILIATION_POLL_INTERVAL_MS;
    void this.runOnce().catch((error) => this.options.onError?.(error));
    this.timer = setInterval(() => {
      void this.runOnce().catch((error) => this.options.onError?.(error));
    }, interval);
    // Do not keep a process alive solely for this fallback worker.
    (this.timer as any).unref?.();
  }

  stop(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  private deferWithBackoff(trackingId: string, now: number): void {
    const previous = this.schedule.get(trackingId);
    const failures = (previous?.failures ?? 0) + 1;
    const base = Math.max(1000, this.options.baseBackoffMs ?? PAYOUT_RECONCILIATION_BASE_BACKOFF_MS);
    const max = Math.max(base, this.options.maxBackoffMs ?? PAYOUT_RECONCILIATION_MAX_BACKOFF_MS);
    const delay = Math.min(max, base * (2 ** Math.min(failures - 1, 20)));
    this.schedule.set(trackingId, { failures, nextAt: now + delay });
  }
}
