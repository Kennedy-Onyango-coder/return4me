import { describe, expect, it } from 'vitest';
import {
  SETTLEMENT_DISPUTE_WINDOW_MS,
  DEFAULT_SETTLEMENT_REVIEW_WINDOW_MINUTES,
  resolveSettlementReviewWindowMinutes,
  isSettlementReviewDue,
  SETTLEMENT_SWEEP_INTERVAL_MS,
  hasSettlementWindowElapsed,
  isAutomaticSettlementCandidate,
} from '../settlementPolicy';

describe('30-minute automatic settlement policy', () => {
  it('uses a 30-minute dispute/review window and a one-minute sweep cadence', () => {
    expect(SETTLEMENT_DISPUTE_WINDOW_MS).toBe(30 * 60 * 1000);
    expect(SETTLEMENT_SWEEP_INTERVAL_MS).toBe(60 * 1000);
    expect(DEFAULT_SETTLEMENT_REVIEW_WINDOW_MINUTES).toBe(30);
  });

  it('fails closed for missing or invalid deadlines and uses an inclusive boundary', () => {
    const now = Date.parse('2026-12-03T12:30:00.000Z');
    expect(hasSettlementWindowElapsed(null, now)).toBe(false);
    expect(hasSettlementWindowElapsed('not-a-date', now)).toBe(false);
    expect(hasSettlementWindowElapsed('2026-12-03T12:30:00.000Z', now)).toBe(true);
    expect(hasSettlementWindowElapsed('2026-12-03T12:30:00.001Z', now)).toBe(false);
  });

  it('resolves a configurable review duration and falls back safely', () => {
    expect(resolveSettlementReviewWindowMinutes('45')).toBe(45);
    expect(resolveSettlementReviewWindowMinutes('1')).toBe(1);
    expect(resolveSettlementReviewWindowMinutes('1440')).toBe(1440);
    expect(resolveSettlementReviewWindowMinutes('0')).toBe(30);
    expect(resolveSettlementReviewWindowMinutes('1441')).toBe(30);
    expect(resolveSettlementReviewWindowMinutes('abc')).toBe(30);
    expect(resolveSettlementReviewWindowMinutes(undefined)).toBe(30);
  });

  it('identifies due claims for automatic approval without authorizing payout', () => {
    const due = '2026-12-03T12:29:59.000Z';
    const now = Date.parse('2026-12-03T12:30:00.000Z');
    expect(isSettlementReviewDue({ status: 'pending_settlement', settle_at: due }, now)).toBe(true);
    expect(isSettlementReviewDue({ status: 'disputed', settle_at: due }, now)).toBe(false);
    expect(isSettlementReviewDue({ status: 'pending_settlement', settle_at: null }, now)).toBe(false);
    expect(isAutomaticSettlementCandidate({ status: 'pending_settlement', settle_at: due }, now)).toBe(false);
  });

  it('never treats elapsed time alone as payout authorization', () => {
    const due = '2026-12-03T12:29:59.000Z';
    const now = Date.parse('2026-12-03T12:30:00.000Z');
    expect(isAutomaticSettlementCandidate({ status: 'pending_settlement', settle_at: due }, now)).toBe(false);
    expect(isAutomaticSettlementCandidate({ status: 'disputed', settle_at: due, settlement_approved_at: due }, now)).toBe(false);
    expect(isAutomaticSettlementCandidate({ status: 'pending_settlement', settle_at: null, settlement_approved_at: due }, now)).toBe(false);
    expect(isAutomaticSettlementCandidate({ status: 'pending_settlement', settle_at: due, settlement_approved_at: due }, now)).toBe(true);
  });
});
