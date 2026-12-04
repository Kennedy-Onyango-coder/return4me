import { describe, it, expect } from 'vitest';
import {
  computeRecoveryFee,
  FeeEngineCategoryInput,
  resolveItemLockedPricing,
  PRICING_MODE_FLAT_ADMIN_OVERRIDE,
  PRICING_MODE_RECOVERY_FEE_ENGINE,
} from '../feeEngine';

// The Recovery Fee Engine is the single source of truth for how much an
// owner pays and how it's split — a bug here either overcharges an owner,
// underpays a finder/agent, or breaks the invariant that finder+agent+
// platform must sum to exactly totalFee (money literally doesn't balance).
// These tests pin down the financial-integrity guarantees the module
// docstring promises, not just its happy path.

const baseCategory: FeeEngineCategoryInput = {
  base_fee: 300,
  complexity_fee: 100,
  delay_fee: 50,
  ceiling_percent: 10,
  finder_pct: 33,
  agent_pct: 25,
  platform_pct: 42,
  finder_reward_cap: null,
};

describe('computeRecoveryFee', () => {
  it('uses rawFee (base+complexity+delay) when no declared value is given', () => {
    const result = computeRecoveryFee(baseCategory, null);
    expect(result.totalFee).toBe(450); // 300 + 100 + 50
    expect(result.ceilingApplied).toBe(false);
  });

  it('applies the ceiling when it is lower than rawFee', () => {
    // 10% of 2000 = 200, which is less than rawFee (450)
    const result = computeRecoveryFee(baseCategory, 2000);
    expect(result.totalFee).toBe(200);
    expect(result.ceilingApplied).toBe(true);
    expect(result.ceilingValue).toBe(200);
  });

  it('never raises the fee above rawFee even with a very high declared value', () => {
    // 10% of 100000 = 10000, far above rawFee (450) — ceiling should never win here
    const result = computeRecoveryFee(baseCategory, 100000);
    expect(result.totalFee).toBe(450);
    expect(result.ceilingApplied).toBe(false);
  });

  it('finder + agent + platform always sum to exactly totalFee (no declared value)', () => {
    const result = computeRecoveryFee(baseCategory, null);
    const sum = result.finderAmount + result.agentAmount + result.platformAmount;
    expect(sum).toBeCloseTo(result.totalFee, 2);
  });

  it('finder + agent + platform always sum to exactly totalFee (ceiling applied)', () => {
    const result = computeRecoveryFee(baseCategory, 500); // ceiling = 50, well under rawFee
    const sum = result.finderAmount + result.agentAmount + result.platformAmount;
    expect(sum).toBeCloseTo(result.totalFee, 2);
  });

  it('splits totalFee by the fixed platform percentages', () => {
    const result = computeRecoveryFee(baseCategory, null);
    expect(result.finderAmount).toBeCloseTo(450 * 0.33, 2);
    expect(result.agentAmount).toBeCloseTo(450 * 0.25, 2);
  });

  it('ignores legacy finder caps so the documented percentages remain invariant', () => {
    const capped: FeeEngineCategoryInput = { ...baseCategory, finder_reward_cap: 50 };
    const result = computeRecoveryFee(capped, null);
    expect(result.finderCapApplied).toBe(false);
    expect(result.finderAmount).toBeCloseTo(450 * 0.33, 2);
    expect(result.agentAmount).toBeCloseTo(450 * 0.25, 2);
    expect(result.platformAmount).toBeCloseTo(450 * 0.42, 2);
    expect(result.finderAmount + result.agentAmount + result.platformAmount).toBeCloseTo(result.totalFee, 2);
  });

  it('an item-specific declared value never changes the split percentages, only the ceiling', () => {
    // Two identical categories, one for a cheap item and one for an
    // expensive one, both under their own ceiling — the finder/agent/
    // platform percentages must be identical regardless of item value.
    // This is the core anti-fraud property: a finder's cut is never a
    // function of how expensive the item is.
    const cheap = computeRecoveryFee(baseCategory, 10000); // ceiling well above rawFee, doesn't bind
    const expensive = computeRecoveryFee(baseCategory, 1000000); // same, doesn't bind
    expect(cheap.finderAmount).toBe(expensive.finderAmount);
    expect(cheap.totalFee).toBe(expensive.totalFee);
  });

  it('falls back to rawFee if a misconfigured ceiling would produce a zero or negative fee', () => {
    const zeroCeiling: FeeEngineCategoryInput = { ...baseCategory, ceiling_percent: 0 };
    const result = computeRecoveryFee(zeroCeiling, 1000);
    expect(result.totalFee).toBe(450); // falls back to rawFee, never KES 0
    expect(result.ceilingApplied).toBe(false);
  });

  it('defensively clamps when finder_pct + agent_pct + platform_pct sum to over 100', () => {
    const misconfigured: FeeEngineCategoryInput = { ...baseCategory, finder_pct: 60, agent_pct: 60, platform_pct: 60 };
    const result = computeRecoveryFee(misconfigured, null);
    const sum = result.finderAmount + result.agentAmount + result.platformAmount;
    // Even with wildly misconfigured percentages, the three shares must
    // never sum to more than totalFee — money paid out can never exceed
    // money collected.
    expect(sum).toBeCloseTo(result.totalFee, 2);
    expect(result.platformAmount).toBeGreaterThanOrEqual(0);
    expect(result.agentAmount).toBeGreaterThanOrEqual(0);
    expect(result.finderAmount).toBeGreaterThanOrEqual(0);
  });

  it('ignores an invalid declared value (zero, negative, NaN) and falls back to rawFee', () => {
    expect(computeRecoveryFee(baseCategory, 0).totalFee).toBe(450);
    expect(computeRecoveryFee(baseCategory, -500).totalFee).toBe(450);
    expect(computeRecoveryFee(baseCategory, NaN).totalFee).toBe(450);
  });
});


describe('resolveItemLockedPricing — the price and split locked onto a new item', () => {
  const completeCategory = {
    ...baseCategory,
    total_fee: 900,
    finder_share: 180,
    agent_share: 270,
    platform_share: 450,
    is_admin_modified: false,
  };

  it('uses the recovery fee engine when the category is not in Admin override mode', () => {
    const locked = resolveItemLockedPricing(completeCategory, null);
    expect(locked.mode).toBe(PRICING_MODE_RECOVERY_FEE_ENGINE);
    expect(locked.totalFee).toBe(450);
    expect(locked.finderShare + locked.agentShare + locked.platformShare).toBeCloseTo(locked.totalFee, 2);
  });

  it('uses the explicit Admin flat override when is_admin_modified is true', () => {
    const locked = resolveItemLockedPricing({ ...completeCategory, is_admin_modified: true }, null);
    expect(locked.mode).toBe(PRICING_MODE_FLAT_ADMIN_OVERRIDE);
    expect(locked.totalFee).toBe(900);
    expect(locked.finderShare).toBe(180);
    expect(locked.agentShare).toBe(270);
    expect(locked.platformShare).toBe(450);
    expect(locked.finderShare + locked.agentShare + locked.platformShare).toBe(locked.totalFee);
  });

  it('uses the Admin-owned replacement-value reference when pricing a new item', () => {
    const categoryWithReference = {
      ...completeCategory,
      base_fee: 400,
      complexity_fee: 0,
      delay_fee: 0,
      ceiling_percent: 10,
      replacement_value_reference: 2000,
    };
    const locked = resolveItemLockedPricing(categoryWithReference, 50000);
    expect(locked.totalFee).toBe(200);
    expect(locked.ceilingApplied).toBe(true);
    expect(locked.finderShare).toBe(66);
    expect(locked.agentShare).toBe(50);
    expect(locked.platformShare).toBe(84);
  });


  it('honours an Admin-adjusted category ceiling percentage', () => {
    const categoryWithReference = {
      ...completeCategory,
      base_fee: 400,
      complexity_fee: 0,
      delay_fee: 0,
      ceiling_percent: 5,
      replacement_value_reference: 2000,
    };
    const locked = resolveItemLockedPricing(categoryWithReference, 50000);
    expect(locked.totalFee).toBe(100);
    expect(locked.finderShare).toBe(33);
    expect(locked.agentShare).toBe(25);
    expect(locked.platformShare).toBe(42);
  });
  it('ignores caller-supplied replacement estimates when no Admin reference exists', () => {
    const locked = resolveItemLockedPricing(completeCategory, 1000);
    expect(locked.totalFee).toBe(450);
    expect(locked.ceilingApplied).toBe(false);
    expect(locked.finderShare + locked.agentShare + locked.platformShare).toBeCloseTo(locked.totalFee, 2);
  });
});
