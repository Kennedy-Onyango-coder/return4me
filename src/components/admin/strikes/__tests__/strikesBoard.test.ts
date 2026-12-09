import { describe, expect, it } from 'vitest';
import {
  PAYMENT_STRIKE_ACTIVE_WINDOW_MS,
  PAYMENT_STRIKE_RESTRICTION_THRESHOLD,
} from '../../../../config/paymentStrikePolicy';
import {
  STRIKE_ACTIVE_WINDOW_DAYS,
  STRIKE_EMPTY_VALUE,
  STRIKE_LIMIT,
  STRIKE_EMPTY_FILTERS,
  filterStrikeRows,
  paginateStrikeRows,
  selectStrikeRow,
  strikeActiveCount,
  strikeClearedLabel,
  strikeConsequenceNote,
  strikeDayText,
  strikeFullPhone,
  strikeHasActiveFilters,
  strikeIsBlocked,
  strikeIsOneAway,
  strikeMaskedPhone,
  strikeRawCount,
  strikeRowKey,
  strikeRowSearchText,
  strikeRowWindowText,
  strikeState,
  strikeStateLabel,
  strikeTiles,
  strikeTimestampText,
  strikeWithinPeriod,
  type AdminPaymentStrikeRow,
} from '../strikesBoard';

// =============================================================================
// STEP 15 (GROUP H - item 14) - THE PAYMENT STRIKES BOARD'S READ MODEL
// =============================================================================
// These are the invariants the board is built on, tested without React:
//   1. the two mirrored constants EQUAL the policy module the server enforces;
//   2. the restriction is decided from `active_strike_count` - the count the claims
//      gate reads - and NEVER from the raw aggregate `strike_count` the old table
//      misread as `strike.count` (a key the endpoint does not even return);
//   3. a missing figure prints an em dash and an uncounted row is `Not counted`,
//      never `Clear`;
//   4. the mask hides the middle of the number and nothing else;
//   5. the period windows and the chips only narrow rows already in hand.
// =============================================================================

const blocked: AdminPaymentStrikeRow = {
  phone_number: '+254733123551',
  strike_count: 3,
  active_strike_count: 3,
  last_strike_at: '2026-12-04T09:20:00.000Z',
  is_cleared_by_admin: false,
  legacy_strike_count: 3,
  legacy_last_strike_at: '2026-12-04T09:20:00.000Z',
};

const oneAway: AdminPaymentStrikeRow = {
  phone_number: '+254711456220',
  strike_count: 2,
  active_strike_count: 2,
  last_strike_at: '2026-12-03T16:05:00.000Z',
  is_cleared_by_admin: false,
  legacy_strike_count: null,
  legacy_last_strike_at: null,
};

const clearedRow: AdminPaymentStrikeRow = {
  phone_number: '+254700000001',
  strike_count: 0,
  active_strike_count: 0,
  last_strike_at: null,
  is_cleared_by_admin: true,
};

const rows = [blocked, oneAway, clearedRow];

/** A clock inside the fixture's window, so the period tests do not drift. */
const NOW = new Date('2026-12-05T00:00:00.000Z');

describe('the board states the policy the server enforces', () => {
  it('mirrors the restriction threshold exactly', () => {
    expect(STRIKE_LIMIT).toBe(PAYMENT_STRIKE_RESTRICTION_THRESHOLD);
  });

  it('mirrors the active window exactly', () => {
    expect(STRIKE_ACTIVE_WINDOW_DAYS * 24 * 60 * 60 * 1000).toBe(PAYMENT_STRIKE_ACTIVE_WINDOW_MS);
  });
});

describe('the restriction comes from the count the gate reads', () => {
  it('reads active_strike_count, not the raw aggregate', () => {
    expect(strikeActiveCount(blocked)).toBe(3);
    expect(strikeRawCount(blocked)).toBe(3);
  });

  it('never blocks on the raw aggregate when the active count is below the limit', () => {
    // The old table decided from the aggregate (as `strike.count`, which was
    // undefined). Five historical strikes, one still active: NOT blocked.
    const mostlyHistory: AdminPaymentStrikeRow = {
      phone_number: '+254700000002',
      strike_count: 5,
      active_strike_count: 1,
    };
    expect(strikeIsBlocked(mostlyHistory)).toBe(false);
    expect(strikeState(mostlyHistory)).toBe('clear');
    expect(strikeRawCount(mostlyHistory)).toBe(5);
  });

  it('blocks at the limit and above, and does not block one below it', () => {
    expect(strikeIsBlocked({ phone_number: '+1', active_strike_count: 2 })).toBe(false);
    expect(strikeIsBlocked({ phone_number: '+1', active_strike_count: 3 })).toBe(true);
    expect(strikeIsBlocked({ phone_number: '+1', active_strike_count: 7 })).toBe(true);
  });

  it('says one-away only at exactly one below the limit', () => {
    expect(strikeIsOneAway({ phone_number: '+1', active_strike_count: 2 })).toBe(true);
    expect(strikeIsOneAway({ phone_number: '+1', active_strike_count: 1 })).toBe(false);
    expect(strikeIsOneAway({ phone_number: '+1', active_strike_count: 3 })).toBe(false);
  });

  it('parses the numeric strings a Postgres column can arrive as', () => {
    expect(strikeActiveCount({ phone_number: '+1', active_strike_count: '3' })).toBe(3);
    expect(strikeActiveCount({ phone_number: '+1', active_strike_count: '' })).toBeNull();
    expect(strikeActiveCount({ phone_number: '+1', active_strike_count: 'nope' })).toBeNull();
    expect(strikeActiveCount({ phone_number: '+1' })).toBeNull();
  });
});

describe('the four states and their words', () => {
  it('names the state the gate would enforce', () => {
    expect(strikeState(blocked)).toBe('blocked');
    expect(strikeState(oneAway)).toBe('near-limit');
    expect(strikeState(clearedRow)).toBe('clear');
  });

  it('calls an uncounted row "Not counted" rather than "Clear"', () => {
    const uncounted: AdminPaymentStrikeRow = { phone_number: '+254700000003' };
    expect(strikeState(uncounted)).toBe('unknown');
    expect(strikeStateLabel(uncounted)).toBe('Not counted');
  });

  it('uses the drawing’s pill vocabulary', () => {
    expect(strikeStateLabel(blocked)).toBe('Blocked from claims');
    expect(strikeStateLabel(oneAway)).toBe('1 away from limit');
    expect(strikeStateLabel(clearedRow)).toBe('Clear');
  });
});

describe('the phone is masked in the table and whole on the panel', () => {
  it('derives the drawn national mask from the stored E.164 number', () => {
    expect(strikeMaskedPhone(blocked)).toBe('0733 \u2022\u2022\u2022 551');
    expect(strikeMaskedPhone(oneAway)).toBe('0711 \u2022\u2022\u2022 220');
  });

  it('keeps a number that is not the Kenyan E.164 form exactly as stored', () => {
    expect(strikeMaskedPhone({ phone_number: '0712345678' })).toBe('0712 \u2022\u2022\u2022 678');
    expect(strikeMaskedPhone({ phone_number: '12345' })).toBe('12345');
    expect(strikeMaskedPhone({ phone_number: '' })).toBe('Phone not recorded');
  });

  it('prints the whole number for the panel, and an em dash when there is none', () => {
    expect(strikeFullPhone(blocked)).toBe('+254733123551');
    expect(strikeFullPhone({ phone_number: '   ' })).toBe(STRIKE_EMPTY_VALUE);
  });

  it('matches a typed national number against the stored digits', () => {
    expect(strikeRowSearchText(blocked)).toContain('0733');
    expect(strikeRowSearchText(blocked)).toContain('+254733123551');
    expect(strikeRowSearchText(blocked)).toContain('254733123551');
  });
});

describe('the last-strike day is printed in UTC, never in the reader’s zone', () => {
  it('prints the drawn `4 Dec`', () => {
    expect(strikeDayText(blocked)).toBe('4 Dec');
    expect(strikeDayText(oneAway)).toBe('3 Dec');
  });

  it('prints the exact stamp on the panel', () => {
    expect(strikeTimestampText(blocked)).toBe('4 Dec 2026, 09:20 UTC');
  });

  it('prints an em dash / "Not recorded" when no stamp was stored', () => {
    expect(strikeDayText(clearedRow)).toBe(STRIKE_EMPTY_VALUE);
    expect(strikeTimestampText(clearedRow)).toBe('Not recorded');
    expect(strikeDayText({ phone_number: '+1', last_strike_at: 'not-a-date' })).toBe(STRIKE_EMPTY_VALUE);
  });
});

describe('the period windows narrow the rows in hand', () => {
  it('keeps everything on All time', () => {
    expect(strikeWithinPeriod(blocked, 'all', NOW)).toBe(true);
    expect(strikeWithinPeriod(clearedRow, 'all', NOW)).toBe(true);
  });

  it('windows by the last strike', () => {
    expect(strikeWithinPeriod(blocked, '7d', NOW)).toBe(true);
    expect(strikeWithinPeriod(blocked, '7d', new Date('2026-12-20T00:00:00.000Z'))).toBe(false);
    expect(strikeWithinPeriod(blocked, '30d', new Date('2026-12-20T00:00:00.000Z'))).toBe(true);
  });

  it('keeps a row whose timestamp was never recorded', () => {
    // Hiding a restriction because its timestamp is missing would hide a person the
    // gate may still be blocking.
    expect(strikeWithinPeriod(clearedRow, '7d', NOW)).toBe(true);
  });
});

describe('the filter card narrows what the read returned', () => {
  it('shows every row on the default filters', () => {
    expect(filterStrikeRows(rows, STRIKE_EMPTY_FILTERS, NOW)).toHaveLength(3);
  });

  it('finds a row by the digits a person would type', () => {
    expect(filterStrikeRows(rows, { ...STRIKE_EMPTY_FILTERS, search: '0733' }, NOW)).toEqual([blocked]);
    expect(filterStrikeRows(rows, { ...STRIKE_EMPTY_FILTERS, search: '+254711456220' }, NOW)).toEqual([oneAway]);
    expect(filterStrikeRows(rows, { ...STRIKE_EMPTY_FILTERS, search: '551' }, NOW)).toEqual([blocked]);
    expect(filterStrikeRows(rows, { ...STRIKE_EMPTY_FILTERS, search: '999' }, NOW)).toEqual([]);
  });

  it('filters by the two drawn chips', () => {
    expect(filterStrikeRows(rows, { ...STRIKE_EMPTY_FILTERS, chip: 'blocked' }, NOW)).toEqual([blocked]);
    expect(filterStrikeRows(rows, { ...STRIKE_EMPTY_FILTERS, chip: 'near-limit' }, NOW)).toEqual([oneAway]);
  });

  it('combines the chip, the period and the search', () => {
    const narrowed = filterStrikeRows(
      rows,
      { search: '0733', chip: 'blocked', period: '7d' },
      NOW,
    );
    expect(narrowed).toEqual([blocked]);
    expect(
      filterStrikeRows(rows, { search: '0733', chip: 'near-limit', period: 'all' }, NOW),
    ).toEqual([]);
  });

  it('knows when a filter is doing something', () => {
    expect(strikeHasActiveFilters(STRIKE_EMPTY_FILTERS)).toBe(false);
    expect(strikeHasActiveFilters({ ...STRIKE_EMPTY_FILTERS, search: '0733' })).toBe(true);
    expect(strikeHasActiveFilters({ ...STRIKE_EMPTY_FILTERS, chip: 'blocked' })).toBe(true);
    expect(strikeHasActiveFilters({ ...STRIKE_EMPTY_FILTERS, period: '30d' })).toBe(true);
  });
});

describe('paging is a window over the rows this read returned', () => {
  it('returns the first page and says the real window', () => {
    const page = paginateStrikeRows(rows, 1, 2);
    expect(page.rows).toEqual([blocked, oneAway]);
    expect(page.pageCount).toBe(2);
    expect(page.start).toBe(1);
    expect(page.end).toBe(2);
    expect(strikeRowWindowText(page)).toBe('1\u20132 of 3 rows this read returned');
  });

  it('clamps a page that no longer exists', () => {
    const page = paginateStrikeRows(rows, 99, 2);
    expect(page.page).toBe(2);
    expect(page.rows).toEqual([clearedRow]);
    expect(page.end).toBe(3);
  });

  it('says so when there is nothing to show', () => {
    const page = paginateStrikeRows([], 1, 10);
    expect(page.pageCount).toBe(1);
    expect(strikeRowWindowText(page)).toBe('No rows to show');
  });

  it('defaults to the drawn ten-row window', () => {
    expect(paginateStrikeRows(rows, 1).pageSize).toBe(10);
  });
});

describe('the KPI strip reports what the payload actually carries', () => {
  const tiles = strikeTiles(rows);
  const byKey = (key: string) => {
    const tile = tiles.find((item) => item.key === key);
    if (!tile) throw new Error(`missing tile ${key}`);
    return tile;
  };

  it('counts the loaded rows, and says the figure is this read', () => {
    expect(tiles).toHaveLength(4);
    expect(byKey('with-strikes').value).toBe('3');
    expect(byKey('with-strikes').hint).toBe('in this read');
  });

  it('counts the blocked rows from the enforced count', () => {
    expect(byKey('blocked').value).toBe('1');
    expect(byKey('blocked').tone).toBe('risk');
  });

  it('states the configured limit instead of counting rows', () => {
    expect(byKey('limit').value).toBe(String(STRIKE_LIMIT));
    expect(byKey('limit').hint).toBe('active strikes block new claims');
  });

  it('reports the rows the server marked cleared, not an invented 30-day window', () => {
    expect(byKey('cleared').label).toBe('Cleared by admin');
    expect(byKey('cleared').value).toBe('1');
  });

  it('is quiet when nothing is blocked or cleared', () => {
    const quiet = strikeTiles([clearedRow]);
    expect(quiet.find((item) => item.key === 'blocked')?.tone).toBe('neutral');
    expect(quiet.find((item) => item.key === 'blocked')?.hint).toBe('nobody is restricted');
  });
});

describe('the selection is tri-valued', () => {
  it('opens the first row before the operator chooses (the drawn state)', () => {
    const selection = selectStrikeRow(rows, undefined);
    expect(selection.id).toBe(strikeRowKey(blocked));
    expect(selection.row).toBe(blocked);
  });

  it('opens the row the operator chose', () => {
    expect(selectStrikeRow(rows, strikeRowKey(oneAway)).row).toBe(oneAway);
  });

  it('keeps a closed panel closed', () => {
    expect(selectStrikeRow(rows, null)).toEqual({ id: null, row: null });
  });

  it('falls back to the first row when the chosen one left the page', () => {
    expect(selectStrikeRow([oneAway], strikeRowKey(blocked)).row).toBe(oneAway);
  });

  it('selects nothing on an empty page', () => {
    expect(selectStrikeRow([], strikeRowKey(blocked))).toEqual({ id: null, row: null });
  });

  it('keys a row by the phone the record is filed under', () => {
    expect(strikeRowKey(blocked)).toBe('strike:+254733123551');
  });
});

describe('the panel states the consequence the gate would enforce', () => {
  it('states the drawn sentence for a blocked person, and nothing for a clear one', () => {
    expect(strikeConsequenceNote(blocked)).toBe('Cannot start new claims until strikes are cleared.');
    expect(strikeConsequenceNote(oneAway)).toBe(
      'One more strike blocks new claims until an administrator clears them.',
    );
    expect(strikeConsequenceNote(clearedRow)).toBeNull();
  });

  it('prints the cleared flag in words, and never assumes "No"', () => {
    expect(strikeClearedLabel(clearedRow)).toBe('Yes');
    expect(strikeClearedLabel(blocked)).toBe('No');
    expect(strikeClearedLabel({ phone_number: '+1' })).toBe('Not recorded');
  });
});



