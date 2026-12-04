import { describe, expect, it } from 'vitest';
import {
  CATEGORY_PAYOUT_PERCENTAGES,
  calculateCategoryPayoutSplit,
  deriveCategoryFeeComponents,
} from './categoryPayouts';

describe('canonical category payout policy', () => {
  it('uses the documented 33/25/42 allocation', () => {
    expect(CATEGORY_PAYOUT_PERCENTAGES).toEqual({ finder: 33, agent: 25, platform: 42 });
  });

  it('calculates the KES 400 example exactly', () => {
    expect(calculateCategoryPayoutSplit(400)).toEqual({
      totalFee: 400,
      finderShare: 132,
      agentShare: 100,
      platformShare: 168,
    });
  });

  it('reconciles odd-cent amounts without losing a cent', () => {
    for (const amount of [0.01, 0.05, 10.01, 99.99, 400, 1234.56]) {
      const split = calculateCategoryPayoutSplit(amount);
      expect(Number((split.finderShare + split.agentShare + split.platformShare).toFixed(2)))
        .toBe(split.totalFee);
    }
  });

  it('rejects invalid fee inputs', () => {
    expect(() => calculateCategoryPayoutSplit(-1)).toThrow();
    expect(() => calculateCategoryPayoutSplit(Number.NaN)).toThrow();
    expect(() => calculateCategoryPayoutSplit(Number.POSITIVE_INFINITY)).toThrow();
  });

  it('derives effort components that reconcile to the configured customer fee', () => {
    for (const sensitive of [true, false]) {
      const parts = deriveCategoryFeeComponents(400, sensitive);
      expect(Number((parts.base_fee + parts.complexity_fee + parts.delay_fee).toFixed(2))).toBe(400);
      expect(parts.base_fee).toBe(280);
      expect(parts.complexity_fee).toBe(sensitive ? 100 : 72);
      expect(parts.delay_fee).toBe(sensitive ? 20 : 48);
    }
  });
});
