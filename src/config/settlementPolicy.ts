/**
 * Shared settlement timing policy for the handover, Admin console and executor.
 * Admin authorization is required; elapsed time alone never authorizes payment.
 */
export const SETTLEMENT_DISPUTE_WINDOW_MS = 30 * 60 * 1000;
export const SETTLEMENT_SWEEP_INTERVAL_MS = 60 * 1000;
export const SETTLEMENT_DISPUTE_WINDOW_LABEL = '30 minutes';

export function hasSettlementWindowElapsed(
  settleAt: Date | string | null | undefined,
  now: number = Date.now(),
): boolean {
  if (!settleAt) return false;
  const timestamp = settleAt instanceof Date ? settleAt.getTime() : new Date(settleAt).getTime();
  return Number.isFinite(timestamp) && timestamp <= now;
}

/** Only a pending handover with a real deadline and a persisted Admin approval is eligible. */
export function isAutomaticSettlementCandidate(
  claim: { status?: string | null; settle_at?: Date | string | null; settlement_approved_at?: Date | string | null },
  now: number = Date.now(),
): boolean {
  return claim?.status === 'pending_settlement'
    && Boolean(claim.settlement_approved_at)
    && hasSettlementWindowElapsed(claim.settle_at, now);
}
