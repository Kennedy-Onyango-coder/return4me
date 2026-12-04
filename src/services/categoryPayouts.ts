/**
 * Canonical category payout allocation.
 *
 * The customer recovery fee is the only amount an administrator configures.
 * These percentages are platform policy and are not category-editable.
 * Amounts are calculated in cents and the platform receives the residual so
 * the ledger always reconciles exactly, including odd-cent totals.
 */
export const CATEGORY_PAYOUT_PERCENTAGES = Object.freeze({
  finder: 33,
  agent: 25,
  platform: 42,
} as const);

export interface CategoryPayoutSplit {
  finderShare: number;
  agentShare: number;
  platformShare: number;
  totalFee: number;
}

export function calculateCategoryPayoutSplit(totalFeeInput: number): CategoryPayoutSplit {
  const totalCents = Math.round((Number(totalFeeInput) + Number.EPSILON) * 100);
  if (!Number.isFinite(totalCents) || totalCents < 0) {
    throw new Error('Category recovery fee must be a finite amount greater than or equal to zero.');
  }
  const finderCents = Math.round(totalCents * CATEGORY_PAYOUT_PERCENTAGES.finder / 100);
  const agentCents = Math.round(totalCents * CATEGORY_PAYOUT_PERCENTAGES.agent / 100);
  const platformCents = totalCents - finderCents - agentCents;
  return {
    finderShare: finderCents / 100,
    agentShare: agentCents / 100,
    platformShare: platformCents / 100,
    totalFee: totalCents / 100,
  };
}

/**
 * Split a category's configured customer fee into transparent effort drivers.
 * Complexity is higher for sensitive-document verification. Delay is the
 * configured processing/coordination allowance, not a per-day late charge.
 * All components reconcile exactly to the configured fee.
 */
export function deriveCategoryFeeComponents(totalFeeInput: number, isSensitive: boolean) {
  const totalCents = Math.round((Number(totalFeeInput) + Number.EPSILON) * 100);
  if (!Number.isFinite(totalCents) || totalCents < 0) {
    throw new Error('Category recovery fee must be a finite amount greater than or equal to zero.');
  }
  const baseCents = Math.round(totalCents * 0.70);
  const complexityCents = Math.round(totalCents * (isSensitive ? 0.25 : 0.18));
  const delayCents = Math.max(0, totalCents - baseCents - complexityCents);
  return {
    base_fee: baseCents / 100,
    complexity_fee: complexityCents / 100,
    delay_fee: delayCents / 100,
  };
}
