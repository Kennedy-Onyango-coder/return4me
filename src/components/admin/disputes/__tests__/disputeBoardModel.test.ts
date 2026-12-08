import { describe, expect, it } from 'vitest';
import {
  DISPUTE_PAGE_SIZE,
  DISPUTE_QUICK_FILTERS,
  EMPTY_DISPUTE_FILTERS,
  disputeCaseOpenLabel,
  disputeMatchText,
  disputeQueueTiles,
  disputeRowWindowText,
  disputeStateLabel,
  disputeStateVariant,
  disputeWinnerLabel,
  filterDisputeCases,
  hasActiveDisputeFilters,
  paginateDisputeCases,
  toDisputeCases,
} from '../disputeCases';

// =============================================================================
// STEP 6 (GROUP H - item 4, Disputes & Refunds) - THE CASE BOARD'S MODEL.
// =============================================================================
// The board renders `dashboardData.disputes` and nothing else: there is no
// dispute list endpoint, so filtering, paging and the tiles are pure presentation
// over the rows one dashboard read already returned. These assertions pin the
// facts that must never drift, because the table, the case aside, the winner
// badge and the two Award buttons all read them:
//
//   * the winner is the claimant whose `claim_id` equals the server-recorded
//     `resolved_claim_id` - never the first element of the array;
//   * a resolution is whatever the durable columns say (`resolved_at` OR
//     `resolved_by`), and a case with neither is reported as open;
//   * a malformed row becomes a REPORTED case, never an exception and never
//     silence;
//   * an active period window EXCLUDES a case whose `created_at` cannot be read
//     (fail-closed - nothing is guessed into a window);
//   * the refund tile prints an em dash until the refund read has succeeded,
//     because a "0" would claim a queue had been checked.
// =============================================================================

const claimant = (role: string, claimId: string, phone: string | null = null) => ({
  role,
  claim_id: claimId,
  owner_phone: phone,
  claim_status: 'active',
  has_paid_escrow: true,
});

const disputeRow = (overrides: Record<string, unknown> = {}) => ({
  id: 'DSP-1',
  item_id: 'ITM-1',
  created_at: '2026-11-01T09:00:00.000Z',
  resolved_at: null,
  resolved_by: null,
  resolved_claim_id: null,
  claimants: [
    claimant('original', 'CLM-A', '254700000001'),
    claimant('contesting', 'CLM-B', '254700000002'),
  ],
  ...overrides,
});

/** The single case a one-row payload normalises to. */
const oneCase = (overrides: Record<string, unknown> = {}) => toDisputeCases([disputeRow(overrides)])[0];

describe('STEP 6: the winner is the server-recorded claim, never array position', () => {
  it('names Claimant B when resolved_claim_id is B, even though B is the second row', () => {
    const entry = oneCase({ resolved_claim_id: 'CLM-B', resolved_by: 'admin@r4m.test' });

    expect(entry.resolved).toBe(true);
    expect(entry.winner).toBe('contesting');
    expect(disputeWinnerLabel(entry)).toBe('Awarded to Claimant B');
  });

  it('names Claimant A when the claimants arrive in the opposite order', () => {
    const entry = oneCase({
      resolved_claim_id: 'CLM-A',
      resolved_by: 'admin@r4m.test',
      claimants: [
        claimant('contesting', 'CLM-B', '254700000002'),
        claimant('original', 'CLM-A', '254700000001'),
      ],
    });

    expect(entry.winner).toBe('original');
    expect(disputeWinnerLabel(entry)).toBe('Awarded to Claimant A');
  });

  it('reports a resolution whose claim is not among the claimants as decided without a winner', () => {
    const entry = oneCase({ resolved_claim_id: 'CLM-OTHER', resolved_by: 'admin@r4m.test' });

    expect(entry.resolved).toBe(true);
    expect(entry.resolvedClaimId).toBe('CLM-OTHER');
    expect(entry.winner).toBeNull();
    // No claimant was awarded, so no claimant is named as the awardee.
    expect(disputeWinnerLabel(entry)).toBe('');
  });

  it('calls a clash with neither resolved_at nor resolved_by open', () => {
    const entry = oneCase();

    expect(entry.resolved).toBe(false);
    expect(disputeWinnerLabel(entry)).toBe('');
    expect(disputeStateLabel(entry)).toBe('Open');
  });

  it('accepts resolved_by alone as the resolution, exactly as the console always has', () => {
    const entry = oneCase({ resolved_by: 'admin@r4m.test' });

    expect(entry.resolved).toBe(true);
    expect(entry.resolvedBy).toBe('admin@r4m.test');
    expect(entry.resolvedAtMs).toBeNull();
    expect(disputeStateLabel(entry)).toBe('Resolved');
  });

  it('accepts resolved_at alone as the resolution', () => {
    const entry = oneCase({ resolved_at: '2026-11-05T10:00:00.000Z' });

    expect(entry.resolved).toBe(true);
    expect(entry.resolvedAtMs).toBe(Date.parse('2026-11-05T10:00:00.000Z'));
  });

  it('uses the two historical state words and the shared badge variants', () => {
    expect(disputeStateVariant(oneCase())).toBe('warning');
    expect(disputeStateVariant(oneCase({ resolved_by: 'admin@r4m.test' }))).toBe('neutral');
  });
});

describe('STEP 6: a malformed payload is reported, never thrown', () => {
  it('returns no cases when the payload is not a list at all', () => {
    expect(toDisputeCases(undefined)).toEqual([]);
    expect(toDisputeCases(null)).toEqual([]);
    expect(toDisputeCases('nope')).toEqual([]);
    expect(toDisputeCases({ disputes: [] })).toEqual([]);
  });

  it('keeps an unreadable row as a case with empty fields', () => {
    const entry = toDisputeCases([null])[0];

    expect(entry.id).toBe('');
    expect(entry.itemId).toBe('');
    expect(entry.raisedAtMs).toBeNull();
    expect(entry.resolved).toBe(false);
    expect(entry.claimants).toEqual([]);
    expect(entry.hasClaimants).toBe(false);
    // The reference control still announces something a screen reader can use.
    expect(disputeCaseOpenLabel(entry)).toBe('Open dispute unknown reference');
  });

  it('flags claimants whose claim id never came back, because nothing can be awarded then', () => {
    const entry = oneCase({
      claimants: [claimant('original', 'CLM-A'), claimant('contesting', '')],
    });

    expect(entry.hasClaimants).toBe(true);
    expect(entry.missingClaimIds).toBe(true);
  });

  it('treats has_paid_escrow as true only when the literal true arrived', () => {
    const entry = oneCase({
      claimants: [
        { role: 'original', claim_id: 'CLM-A', owner_phone: null, claim_status: null, has_paid_escrow: 'true' },
        { role: 'contesting', claim_id: 'CLM-B', owner_phone: '254700000002', claim_status: 'active', has_paid_escrow: true },
      ],
    });

    expect(entry.claimants[0].has_paid_escrow).toBe(false);
    expect(entry.claimants[0].owner_phone).toBeNull();
    expect(entry.claimants[1].has_paid_escrow).toBe(true);
  });

  it('refuses to read a role the server did not name', () => {
    const entry = oneCase({
      claimants: [{ role: 'winner', claim_id: 'CLM-A', owner_phone: null, claim_status: null }],
    });

    expect(entry.claimants[0].role).toBe('');
  });
});

describe('STEP 6: filters narrow the LOADED cases and never pretend to query', () => {
  const NOW = Date.parse('2026-11-20T12:00:00.000Z');

  const cases = toDisputeCases([
    disputeRow({ id: 'DSP-OPEN', created_at: '2026-11-19T08:00:00.000Z' }),
    disputeRow({
      id: 'DSP-A',
      created_at: '2026-11-10T08:00:00.000Z',
      resolved_by: 'admin@r4m.test',
      resolved_at: '2026-11-11T08:00:00.000Z',
      resolved_claim_id: 'CLM-A',
    }),
    disputeRow({
      id: 'DSP-B',
      created_at: '2026-01-04T08:00:00.000Z',
      resolved_by: 'admin@r4m.test',
      resolved_at: '2026-01-05T08:00:00.000Z',
      resolved_claim_id: 'CLM-B',
    }),
  ]);

  it('offers the five drawn chips in drawing order', () => {
    expect(DISPUTE_QUICK_FILTERS.map((chip) => chip.state)).toEqual([
      'all',
      'open',
      'resolved',
      'awarded-original',
      'awarded-contesting',
    ]);
    expect(DISPUTE_QUICK_FILTERS.map((chip) => chip.label)).toEqual([
      'All',
      'Open',
      'Resolved',
      'Awarded to Claimant A',
      'Awarded to Claimant B',
    ]);
  });

  it('selects only the cases a chip names', () => {
    const ids = (state: (typeof DISPUTE_QUICK_FILTERS)[number]['state']) =>
      filterDisputeCases(cases, { ...EMPTY_DISPUTE_FILTERS, state }, NOW).map((entry) => entry.id);

    expect(ids('all')).toEqual(['DSP-OPEN', 'DSP-A', 'DSP-B']);
    expect(ids('open')).toEqual(['DSP-OPEN']);
    expect(ids('resolved')).toEqual(['DSP-A', 'DSP-B']);
    expect(ids('awarded-original')).toEqual(['DSP-A']);
    expect(ids('awarded-contesting')).toEqual(['DSP-B']);
  });

  it('searches the dispute id, item id, claim ids and claimant phones without case', () => {
    const found = (search: string) =>
      filterDisputeCases(cases, { ...EMPTY_DISPUTE_FILTERS, search }, NOW).map((entry) => entry.id);

    expect(found('dsp-open')).toEqual(['DSP-OPEN']);
    expect(found('ITM-1')).toEqual(['DSP-OPEN', 'DSP-A', 'DSP-B']);
    expect(found('clm-b')).toEqual(['DSP-OPEN', 'DSP-A', 'DSP-B']);
    expect(found('254700000002')).toEqual(['DSP-OPEN', 'DSP-A', 'DSP-B']);
    expect(found('  ')).toEqual(['DSP-OPEN', 'DSP-A', 'DSP-B']);
  });

  it('keeps only the cases raised inside the chosen window, ending now', () => {
    const last7 = filterDisputeCases(cases, { ...EMPTY_DISPUTE_FILTERS, period: 'last7' }, NOW);
    const last30 = filterDisputeCases(cases, { ...EMPTY_DISPUTE_FILTERS, period: 'last30' }, NOW);

    // Raised 2026-11-19 and 2026-11-10 against a window whose floor is local
    // midnight on 2026-11-14, then every case raised this month.
    expect(last7.map((entry) => entry.id)).toEqual(['DSP-OPEN']);
    expect(last30.map((entry) => entry.id)).toEqual(['DSP-OPEN', 'DSP-A']);
  });

  it('excludes a case whose raised date cannot be read rather than guessing it in', () => {
    const unreadable = toDisputeCases([disputeRow({ id: 'DSP-?', created_at: 'not-a-date' })]);
    const shown = filterDisputeCases(unreadable, { ...EMPTY_DISPUTE_FILTERS, period: 'last30' }, NOW);

    expect(shown).toEqual([]);
  });

  it('reports no active filter for the empty state and one for each narrowing', () => {
    expect(hasActiveDisputeFilters(EMPTY_DISPUTE_FILTERS)).toBe(false);
    expect(hasActiveDisputeFilters({ ...EMPTY_DISPUTE_FILTERS, search: 'x' })).toBe(true);
    expect(hasActiveDisputeFilters({ ...EMPTY_DISPUTE_FILTERS, state: 'open' })).toBe(true);
    expect(hasActiveDisputeFilters({ ...EMPTY_DISPUTE_FILTERS, period: 'today' })).toBe(true);
  });
});

describe('STEP 6: paging over the loaded cases, and the footer it prints', () => {
  const many = toDisputeCases(
    Array.from({ length: 60 }, (_unused, index) => disputeRow({ id: `DSP-${index + 1}` })),
  );

  it('slices the loaded cases into pages of the console-sized page', () => {
    const first = paginateDisputeCases(many, 1);
    const last = paginateDisputeCases(many, 3);

    expect(DISPUTE_PAGE_SIZE).toBe(25);
    expect(first.pageCount).toBe(3);
    expect(first.cases).toHaveLength(25);
    expect(first.start).toBe(1);
    expect(first.end).toBe(25);
    expect(last.cases[last.cases.length - 1].id).toBe('DSP-60');
    expect(last.start).toBe(51);
    expect(last.end).toBe(60);
    expect(last.total).toBe(60);
  });

  it('clamps a page that no longer exists instead of showing nothing', () => {
    expect(paginateDisputeCases(many, 99).page).toBe(3);
    expect(paginateDisputeCases(many, 0).page).toBe(1);
    expect(paginateDisputeCases(many, -4).page).toBe(1);
    expect(paginateDisputeCases(many, Number.NaN).page).toBe(1);
    expect(paginateDisputeCases([], 5)).toMatchObject({ page: 1, pageCount: 1, start: 0, end: 0, total: 0 });
  });

  it('says what is on screen in the drawing\u2019s words, and says "loaded"', () => {
    expect(disputeRowWindowText(paginateDisputeCases(many, 2))).toBe('Showing 26\u201350 of 60 loaded disputes');
    // Never "0-0 of 0": an empty board states that nothing was loaded.
    expect(disputeRowWindowText(paginateDisputeCases([], 1))).toBe('No loaded disputes to show');
  });
});

describe('STEP 6: the KPI strip prints only figures the console actually holds', () => {
  it('prints an em dash for the refund queue until that read has succeeded', () => {
    const [, , refunds] = disputeQueueTiles(toDisputeCases([disputeRow()]), null);

    expect(refunds.key).toBe('refunds');
    expect(refunds.value).toBe('\u2014');
    expect(refunds.hint).toContain('has not been read successfully yet');
  });

  it('prints the refund queue count once it has been read, including a real zero', () => {
    const [, , refunds] = disputeQueueTiles(toDisputeCases([disputeRow()]), 0);

    expect(refunds.value).toBe('0');
    expect(refunds.hint).toContain('unknown provider outcome');
  });

  it('counts open, resolved and unawardable cases from the loaded rows', () => {
    const cases = toDisputeCases([
      disputeRow({ id: 'DSP-OPEN' }),
      disputeRow({ id: 'DSP-DONE', resolved_by: 'admin@r4m.test', resolved_claim_id: 'CLM-A' }),
      disputeRow({ id: 'DSP-NO-CLAIMANTS', claimants: [] }),
    ]);
    const tiles = disputeQueueTiles(cases, 2);

    expect(tiles.map((tile) => tile.key)).toEqual(['open', 'resolved', 'refunds', 'blocked']);
    expect(tiles[0]).toMatchObject({ label: 'Open disputes', value: '2', tone: 'attention' });
    expect(tiles[1]).toMatchObject({ label: 'Resolved', value: '1' });
    expect(tiles[2]).toMatchObject({ label: 'Refunds to reconcile', value: '2' });
    // The row that came back without claimants cannot be awarded here at all.
    expect(tiles[3]).toMatchObject({ label: 'Missing claimant details', value: '1', tone: 'risk' });
  });

  it('states the four drawing labels, and never a second "outcome unknown" tile', () => {
    const labels = disputeQueueTiles([], null).map((tile) => tile.label);

    expect(labels).toEqual([
      'Open disputes',
      'Resolved',
      'Refunds to reconcile',
      'Missing claimant details',
    ]);
    expect(labels).not.toContain('Outcome unknown');
  });
});
