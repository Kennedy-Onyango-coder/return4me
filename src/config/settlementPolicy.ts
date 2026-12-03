/**
 * Shared settlement timing policy for handover, the Admin console and executor.
 * The review duration defaults to 30 minutes and can be changed with
 * RETURN4ME_SETTLEMENT_REVIEW_WINDOW_MINUTES without a code change.
 */
export const DEFAULT_SETTLEMENT_REVIEW_WINDOW_MINUTES = 30;
export const MIN_SETTLEMENT_REVIEW_WINDOW_MINUTES = 1;
export const MAX_SETTLEMENT_REVIEW_WINDOW_MINUTES = 24 * 60;

export function resolveSettlementReviewWindowMinutes(value: unknown): number {
  if (typeof value !== 'string' && typeof value !== 'number') {
    return DEFAULT_SETTLEMENT_REVIEW_WINDOW_MINUTES;
  }
  const raw = String(value).trim();
  if (!/^\\d+$/.test(raw)) return DEFAULT_SETTLEMENT_REVIEW_WINDOW_MINUTES;
  const minutes = Number(raw);
  if (
    !Number.isSafeInteger(minutes) ||
    minutes < MIN_SETTLEMENT_REVIEW_WINDOW_MINUTES ||
    minutes > MAX_SETTLEMENT_REVIEW_WINDOW_MINUTES
  ) {
    return DEFAULT_SETTLEMENT_REVIEW_WINDOW_MINUTES;
  }
  return minutes;
}

const configuredWindow = typeof process !== 'undefined'
  ? process.env.RETURN4ME_SETTLEMENT_REVIEW_WINDOW_MINUTES
  : undefined;

export const SETTLEMENT_DISPUTE_WINDOW_MINUTES =
  resolveSettlementReviewWindowMinutes(configuredWindow);
export const SETTLEMENT_DISPUTE_WINDOW_MS =
  SETTLEMENT_DISPUTE_WINDOW_MINUTES * 60 * 1000;
export const SETTLEMENT_SWEEP_INTERVAL_MS = 60 * 1000;
export const SETTLEMENT_DISPUTE_WINDOW_LABEL =
  `${SETTLEMENT_DISPUTE_WINDOW_MINUTES} minute${SETTLEMENT_DISPUTE_WINDOW_MINUTES === 1 ? '' : 's'}`;

export function hasSettlementWindowElapsed(
  settleAt: Date | string | null | undefined,
  now: number = Date.now(),
): boolean {
  if (!settleAt) return false;
  const timestamp = settleAt instanceof Date ? settleAt.getTime() : new Date(settleAt).getTime();
  return Number.isFinite(timestamp) && timestamp <= now;
}

/** A due pending handover is eligible for automatic approval consideration. */
export function isSettlementReviewDue(
  claim: { status?: string | null; settle_at?: Date | string | null },
  now: number = Date.now(),
): boolean {
  return claim?.status === 'pending_settlement'
    && hasSettlementWindowElapsed(claim.settle_at, now);
}

/** Only a due pending handover with durable approval can enter the payout executor. */
export function isAutomaticSettlementCandidate(
  claim: { status?: string | null; settle_at?: Date | string | null; settlement_approved_at?: Date | string | null },
  now: number = Date.now(),
): boolean {
  return isSettlementReviewDue(claim, now) && Boolean(claim.settlement_approved_at);
}
