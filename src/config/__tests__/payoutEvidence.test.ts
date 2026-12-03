import { describe, expect, it } from 'vitest';
import {
  normalizePayoutRecipientForEvidence,
  payoutAmountToCents,
} from '../payoutEvidence';

describe('payout evidence canonicalisation', () => {
  it('compares equivalent Kenyan mobile formats without rewriting till numbers', () => {
    expect(normalizePayoutRecipientForEvidence('0712345678')).toBe('254712345678');
    expect(normalizePayoutRecipientForEvidence('+254 712 345 678')).toBe('254712345678');
    expect(normalizePayoutRecipientForEvidence('0112345678')).toBe('254112345678');
    expect(normalizePayoutRecipientForEvidence('123456')).toBe('123456');
    expect(normalizePayoutRecipientForEvidence(null)).toBe('');
  });

  it('compares amounts as exact cents and refuses missing, negative or malformed values', () => {
    expect(payoutAmountToCents('50.00')).toBe(5000);
    expect(payoutAmountToCents(50)).toBe(5000);
    expect(payoutAmountToCents('50.005')).toBe(5001);
    expect(payoutAmountToCents(null)).toBeNull();
    expect(payoutAmountToCents('-1')).toBeNull();
    expect(payoutAmountToCents('invalid')).toBeNull();
  });
});
