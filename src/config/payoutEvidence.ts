/**
 * Canonical comparison helpers for M-Pesa payout evidence.
 * Personal Kenyan mobile numbers may be stored as 07/01 locally while
 * IntaSend returns the equivalent 254-prefixed account. Till/paybill values
 * are digit-normalised only and are never rewritten as phone numbers.
 */
export function normalizePayoutRecipientForEvidence(value: unknown): string {
  if (typeof value !== 'string' && typeof value !== 'number') return '';
  const digits = String(value).replace(/\D/g, '');
  if (/^0[17]\d{8}$/.test(digits)) return `254${digits.slice(1)}`;
  if (/^254[17]\d{8}$/.test(digits)) return digits;
  return digits;
}

export function payoutAmountToCents(value: unknown): number | null {
  const parsed = typeof value === 'number'
    ? value
    : (typeof value === 'string' && value.trim() ? Number(value) : NaN);
  return Number.isFinite(parsed) && parsed >= 0 ? Math.round(parsed * 100) : null;
}
