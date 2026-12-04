import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import { computeRecoveryFee } from '../services/feeEngine';

// =============================================================================
// CATEGORY FEE PREVIEW — the console must SHOW the split, using the ONE engine
// =============================================================================
// The requirement: an admin enters an amount and the configured percentages, and
// the console shows what those percentages actually pay out — without the admin
// doing the arithmetic, and WITHOUT a second financial calculation existing.
//
// These tests do two things:
//   1. prove the UI consumes `computeRecoveryFee()` and displays ITS results
//      (rather than hand-rolling amount × pct / 100);
//   2. pin the engine-backed numbers for the cases the requirement names, so a
//      displayed split that drifts from the engine fails here.
// =============================================================================

const repoRoot = path.resolve(__dirname, '../..');
const read = (rel: string) => fs.readFileSync(path.resolve(repoRoot, rel), 'utf8');
const adminTsx = read('src/components/AdminView.tsx');
const adminCode = adminTsx.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

/** A category configuration in the shape the engine consumes. */
const category = (over: Partial<Parameters<typeof computeRecoveryFee>[0]> = {}) => ({
  base_fee: 0,
  complexity_fee: 0,
  delay_fee: 0,
  ceiling_percent: 10,
  finder_pct: 33,
  agent_pct: 25,
  platform_pct: 42,
  finder_reward_cap: null,
  ...over,
});

describe('the preview is powered by the ONE authoritative fee engine', () => {
  it('AdminView imports computeRecoveryFee from the shared engine', () => {
    expect(adminTsx).toContain("import { computeRecoveryFee, resolveItemLockedPricing } from '../services/feeEngine'");
  });

  it('the preview feeds the form values into the engine and displays ITS outputs', () => {
    for (const field of [
      'base_fee: components.base_fee',
      'complexity_fee: components.complexity_fee',
      'delay_fee: components.delay_fee',
      'finder_pct: CATEGORY_PAYOUT_PERCENTAGES.finder',
      'agent_pct: CATEGORY_PAYOUT_PERCENTAGES.agent',
      'platform_pct: CATEGORY_PAYOUT_PERCENTAGES.platform',
    ]) {
      expect(adminCode, `preview must feed ${field} to the engine`).toContain(field);
    }
    for (const out of [
      'kes(enginePreview.totalFee)',
      'kes(enginePreview.finderAmount)',
      'kes(enginePreview.agentAmount)',
      'kes(enginePreview.platformAmount)',
      'kes(enginePreviewSplitTotal)',
    ]) {
      expect(adminCode, `preview must render ${out}`).toContain(out);
    }
  });

  it('uses the Admin replacement reference for the ceiling preview', () => {
    expect(adminTsx).toContain('catFormReplacementValueReference');
    expect(adminTsx).toContain('Admin reference replacement value (KES)');
    expect(adminTsx).toContain('10% of this amount');
  });

  it('the preview does NOT hand-roll the split formula (no second implementation)', () => {
    expect(adminCode).not.toMatch(/catFormFinderPct\s*\)\s*\/\s*100/);
    expect(adminCode).not.toMatch(/catFormAgentPct\s*\)\s*\/\s*100/);
    expect(adminCode).not.toMatch(/catFormPlatformPct\s*\)\s*\/\s*100/);
    expect(adminCode).not.toMatch(/\*\s*catFormFinderPct/);
  });

  it('keeps the browser non-authoritative in its messaging', () => {
    expect(adminTsx).toMatch(/server is (still )?the authority|browser is only a preview|server recomputes/i);
  });
});

describe('Case 1 — documented split (1000 at 33 / 25 / 42)', () => {
  const fee = computeRecoveryFee(category({ base_fee: 1000 }), null);

  it('prices the claim fee at the configured amount and splits it as configured', () => {
    expect(fee.totalFee).toBe(1000);
    expect(fee.finderAmount).toBe(330);
    expect(fee.agentAmount).toBe(250);
    expect(fee.platformAmount).toBe(420);
  });

  it('reconciles: finder + agent + platform === claim fee', () => {
    expect(fee.finderAmount + fee.agentAmount + fee.platformAmount).toBe(fee.totalFee);
  });
});

describe('Case 2 — rounding is the engine’s, at 2 decimals', () => {
  const fee = computeRecoveryFee(category({ base_fee: 333.33 }), null);

  it('rounds each share to 2 decimals exactly as the engine reports', () => {
    expect(fee.totalFee).toBe(333.33);
    expect(fee.finderAmount).toBe(110);
    expect(fee.agentAmount).toBe(83.33);
    expect(fee.platformAmount).toBe(140);
  });

  it('still reconciles to the cent after rounding', () => {
    expect(Number((fee.finderAmount + fee.agentAmount + fee.platformAmount).toFixed(2))).toBe(fee.totalFee);
  });

  it('the preview reuses the engine’s rounding rather than rounding again', () => {
    expect(adminCode).not.toMatch(/Math\.round\([\s\S]{0,60}enginePreview/);
  });
});

describe('Case 3 — legacy finder caps cannot alter the fixed allocation', () => {
  const fee = computeRecoveryFee(category({ base_fee: 1000, finder_reward_cap: 100 }), null);

  it('keeps the 33 / 25 / 42 split even when a legacy cap is present', () => {
    expect(fee.finderCapApplied).toBe(false);
    expect(fee.finderAmount).toBe(330);
    expect(fee.agentAmount).toBe(250);
    expect(fee.platformAmount).toBe(420);
  });

  it('still reconciles to the claim fee', () => {
    expect(fee.finderAmount + fee.agentAmount + fee.platformAmount).toBe(fee.totalFee);
  });
});

describe('Case 4 — category-supplied percentages cannot override platform policy', () => {
  const fee = computeRecoveryFee(
    category({ base_fee: 1000, finder_pct: 20, agent_pct: 30, platform_pct: 50 }),
    null,
  );

  it('always applies the documented 33 / 25 / 42 allocation', () => {
    expect(fee.finderAmount).toBe(330);
    expect(fee.agentAmount).toBe(250);
    expect(fee.platformAmount).toBe(420);
    expect(fee.finderAmount + fee.agentAmount + fee.platformAmount).toBe(1000);
  });

  it('the category form presents the fixed allocation as non-editable policy', () => {
    expect(adminTsx).toContain('Fixed payout policy');
    expect(adminTsx).toContain('Finder 33% · Agent 25% · Platform 42%');
  });
});

describe('Case 5 — an empty/incomplete form is NOT given a fabricated fee', () => {
  it('the engine reports zero for an unconfigured category (the baseline being guarded)', () => {
    const fee = computeRecoveryFee(category(), null);
    expect(fee.totalFee).toBe(0);
    expect(fee.finderAmount + fee.agentAmount + fee.platformAmount).toBe(0);
  });

  it('the preview distinguishes "not yet calculable" from a computed value', () => {
    // An unconfigured form must show a prompt, not "KES 0.00" dressed up as a fee.
    expect(adminCode).toContain('catFormAmountEntered');
    expect(adminTsx).toMatch(/Enter a customer recovery fee|not yet calculable/i);
  });

  it('the KES formatter is not applied in the not-yet-calculable branch', () => {
    // Structural proof: the prompt branch is chosen before any kes() call.
    const enterIdx = adminCode.indexOf('catFormAmountEntered ?');
    const kesIdx = adminCode.indexOf('kes(enginePreview.totalFee)');
    expect(enterIdx).toBeGreaterThan(-1);
    expect(kesIdx).toBeGreaterThan(enterIdx);
  });
});
