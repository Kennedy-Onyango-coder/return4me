/**
 * Shared settlement timing and approval policy.
 *
 * Launch defaults: a 30-minute review period and automatic approval enabled.
 * Both settings can be adjusted through environment configuration.
 */
function configuredReviewMinutes(): number {
  const raw = process.env.SETTLEMENT_REVIEW_WINDOW_MINUTES;
  if (raw === undefined || raw.trim() === '') return 30;
  if (!/^\d+$/.test(raw.trim())) return 30;
  const value = Number(raw);
  return Number.isSafeInteger(value) && value >= 1 && value <= 1440 ? value : 30;
}

export const SETTLEMENT_REVIEW_WINDOW_MINUTES = configuredReviewMinutes();
export const SETTLEMENT_DISPUTE_WINDOW_MS = SETTLEMENT_REVIEW_WINDOW_MINUTES * 60 * 1000;
export const SETTLEMENT_SWEEP_INTERVAL_MS = 60 * 1000;
export const SETTLEMENT_DISPUTE_WINDOW_LABEL = `${SETTLEMENT_REVIEW_WINDOW_MINUTES} minute${SETTLEMENT_REVIEW_WINDOW_MINUTES === 1 ? '' : 's'}`;
export const SETTLEMENT_AUTO_APPROVAL_ENABLED =
  String(process.env.SETTLEMENT_AUTO_APPROVAL_ENABLED ?? 'true').trim().toLowerCase() !== 'false';

export function hasSettlementWindowElapsed(
  settleAt: Date | string | null | undefined,
  now: number = Date.now(),
): boolean {
  if (!settleAt) return false;
  const timestamp = settleAt instanceof Date ? settleAt.getTime() : new Date(settleAt).getTime();
  return Number.isFinite(timestamp) && timestamp <= now;
}

/** A due, unapproved claim that the system may approve under the active policy. */
export function isAutomaticApprovalCandidate(
  claim: { status?: string | null; settle_at?: Date | string | null; settlement_approved_at?: Date | string | null },
  now: number = Date.now(),
): boolean {
  return SETTLEMENT_AUTO_APPROVAL_ENABLED
    && claim?.status === 'pending_settlement'
    && claim.settlement_approved_at == null
    && hasSettlementWindowElapsed(claim.settle_at, now);
}

/** Only a pending handover with an elapsed deadline and a persisted approval is eligible for payout initiation. */
export function isAutomaticSettlementCandidate(
  claim: { status?: string | null; settle_at?: Date | string | null; settlement_approved_at?: Date | string | null },
  now: number = Date.now(),
): boolean {
  return claim?.status === 'pending_settlement'
    && Boolean(claim.settlement_approved_at)
    && hasSettlementWindowElapsed(claim.settle_at, now);
}
