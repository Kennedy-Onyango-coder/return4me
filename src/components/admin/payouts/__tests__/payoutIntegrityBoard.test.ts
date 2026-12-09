import { describe, expect, it } from 'vitest';
import {
  EMPTY_PAYOUT_INTEGRITY_FILTERS,
  PAYOUT_INTEGRITY_PAGE_SIZE,
  PAYOUT_INTEGRITY_QUICK_FILTERS,
  filterPayoutIntegrityRows,
  hasActivePayoutIntegrityFilters,
  paginatePayoutIntegrityRows,
  payoutIntegrityHubOpenLabel,
  payoutIntegrityMatchText,
  payoutIntegrityQueueTiles,
  payoutIntegrityRowKey,
  payoutIntegrityRowWindowText,
} from '../payoutIntegrityBoard';
import {
  readPayoutIntegrityHubs,
  summarizePayoutIntegrity,
} from '../payoutIntegrityPresentation';

// =============================================================================
// STEP 7 (GROUP H - item 5, Payout Integrity) — THE DRAWN BOARD'S MODEL, EXECUTED
// =============================================================================
// The board narrows, pages and counts hubs that the dashboard snapshot ALREADY
// returned. Everything that decides what an operator sees is in
// ../payoutIntegrityBoard.ts and is pure, so it is executed here rather than
// asserted as source text.
//
// Pinned, in order of consequence:
//   1. filtering never invents or drops rows: it is a subset of what was loaded;
//   2. "cannot be paid" INCLUDES the rows whose verdict could not be read, which is
//      how the section's own summary counts `notPayable`;
//   3. a figure the payload did not carry is the em dash, never 0;
//   4. paging always leaves exactly one honest page window.
// =============================================================================

const rows = readPayoutIntegrityHubs([
  {
    id: 'hub-payable',
    business_name: 'Payable Hub',
    payout_eligibility: {
      eligible: true,
      risk_class: 'eligible',
      masked_destination: '2547****789',
    },
    pending_earnings: 1500,
    pending_earnings_count: 2,
  },
  {
    id: 'hub-refused',
    business_name: 'Refused Hub',
    payout_eligibility: {
      eligible: false,
      risk_class: 'refused_destination_not_a_personal_mpesa_phone',
      masked_destination: '2541****222',
    },
    pending_earnings: null,
    pending_earnings_count: 4,
  },
  // No `payout_eligibility` at all: a verdict this console cannot read.
  { id: 'hub-unreadable', business_name: 'Unreadable Hub' },
]);

const summary = summarizePayoutIntegrity(rows);

/** Filter with just a chip (the state a chip click produces). */
const byVerdict = (verdict: 'all' | 'eligible' | 'cannot-be-paid' | 'unreadable') =>
  filterPayoutIntegrityRows(rows, { ...EMPTY_PAYOUT_INTEGRITY_FILTERS, verdict });

describe('the board offers only the chips this table can honour', () => {
  it('offers the four verdict states, in drawing order', () => {
    expect(PAYOUT_INTEGRITY_QUICK_FILTERS.map((chip) => chip.verdict)).toEqual([
      'all',
      'eligible',
      'cannot-be-paid',
      'unreadable',
    ]);
    // No "needs provider check" / "pending approval": those describe the OTHER two
    // queues on the drawn board, which are not rows of this table.
    const labels = PAYOUT_INTEGRITY_QUICK_FILTERS.map((chip) => chip.label.toLowerCase());
    expect(labels).not.toContain('needs provider check');
    expect(labels).not.toContain('pending approval');
  });

  it('reports an empty filter state as inactive and any narrowing one as active', () => {
    expect(hasActivePayoutIntegrityFilters(EMPTY_PAYOUT_INTEGRITY_FILTERS)).toBe(false);
    expect(hasActivePayoutIntegrityFilters({ search: '   ', verdict: 'all' })).toBe(false);
    expect(hasActivePayoutIntegrityFilters({ search: 'hub', verdict: 'all' })).toBe(true);
    expect(hasActivePayoutIntegrityFilters({ search: '', verdict: 'eligible' })).toBe(true);
  });
});

describe('filtering narrows the loaded hubs and nothing else', () => {
  it('returns every loaded hub for the default filter state', () => {
    expect(filterPayoutIntegrityRows(rows, EMPTY_PAYOUT_INTEGRITY_FILTERS)).toEqual(rows);
  });

  it('selects exactly the payable hubs for "eligible"', () => {
    expect(byVerdict('eligible').map((row) => row.agentId)).toEqual(['hub-payable']);
  });

  it('counts an unreadable verdict as "cannot be paid", like the summary does', () => {
    const cannotBePaid = byVerdict('cannot-be-paid').map((row) => row.agentId);
    expect(cannotBePaid).toEqual(['hub-refused', 'hub-unreadable']);
    // The chip and the section's own count must agree: nothing unreadable is ever
    // counted as payable, so both totals are the same number.
    expect(cannotBePaid).toHaveLength(summary.notPayable);
  });

  it('exposes the unreadable rows on their own chip', () => {
    expect(byVerdict('unreadable').map((row) => row.agentId)).toEqual(['hub-unreadable']);
  });

  it('searches the hub name, the hub reference and the masked destination only', () => {
    const search = (term: string) =>
      filterPayoutIntegrityRows(rows, { ...EMPTY_PAYOUT_INTEGRITY_FILTERS, search: term }).map(
        (row) => row.agentId,
      );
    expect(search('payable hub')).toEqual(['hub-payable']); // name, case-insensitive
    expect(search('  HUB-REFUSED ')).toEqual(['hub-refused']); // reference, trimmed + casing
    expect(search('2541****222')).toEqual(['hub-refused']); // the masked value as shown
    expect(search('no such hub')).toEqual([]);
  });

  it('never matches a phone number this screen was not sent', () => {
    // The payload carries only the masked destination; a full number is not
    // searchable here because it is not present here.
    expect(
      filterPayoutIntegrityRows(rows, {
        ...EMPTY_PAYOUT_INTEGRITY_FILTERS,
        search: '254712345678',
      }),
    ).toEqual([]);
  });

  it('never returns a row that was not loaded', () => {
    const filtered = byVerdict('cannot-be-paid');
    for (const row of filtered) expect(rows).toContain(row);
  });
});

describe('paging always leaves one honest window', () => {
  // 60 real hub rows: the pager is exercised on the same row type the table takes.
  const many = Array.from({ length: 60 }, (_unused, index) => ({
    ...rows[0],
    agentId: `hub-${index + 1}`,
  }));
  const ids = (list: readonly { agentId: string | null }[]) => list.map((row) => row.agentId);

  it('uses the console-wide page size by default', () => {
    expect(PAYOUT_INTEGRITY_PAGE_SIZE).toBe(25);
    const first = paginatePayoutIntegrityRows(many, 1);
    expect(first.rows).toHaveLength(25);
    expect(first.start).toBe(1);
    expect(first.end).toBe(25);
    expect(first.total).toBe(60);
    expect(first.pageCount).toBe(3);
  });

  it('slices the last page to what is left', () => {
    const last = paginatePayoutIntegrityRows(many, 3);
    expect(ids(last.rows)).toEqual(ids(many.slice(50)));
    expect(last.start).toBe(51);
    expect(last.end).toBe(60);
  });

  it('clamps a page past the end instead of showing nothing', () => {
    const clamped = paginatePayoutIntegrityRows(many, 99);
    expect(clamped.page).toBe(3);
    expect(clamped.rows).toHaveLength(10);
    const low = paginatePayoutIntegrityRows(many, 0);
    expect(low.page).toBe(1);
  });

  it('states one empty page for a list with no rows', () => {
    const empty = paginatePayoutIntegrityRows([], 4);
    expect(empty).toMatchObject({ rows: [], page: 1, pageCount: 1, start: 0, end: 0, total: 0 });
  });

  it('writes the row window in words, never as a bare ratio', () => {
    expect(payoutIntegrityRowWindowText(paginatePayoutIntegrityRows(many, 2))).toBe(
      'Showing 26\u201350 of 60 loaded hubs',
    );
    expect(payoutIntegrityRowWindowText(paginatePayoutIntegrityRows([], 1))).toBe(
      'No loaded hubs to show',
    );
  });
});

describe('the line under the filter card states what matched', () => {
  it('prints no matching figure when the hub list was not read at all', () => {
    expect(payoutIntegrityMatchText(0, 0, 'unreadable')).toBe(
      'The hub list was not read, so nothing can be matched',
    );
  });

  it('distinguishes a read-but-empty payload from a narrowed one', () => {
    expect(payoutIntegrityMatchText(0, 0, 'read')).toBe('This dashboard read returned no hubs');
    expect(payoutIntegrityMatchText(3, 3)).toBe('All 3 loaded hubs shown');
    expect(payoutIntegrityMatchText(1, 3)).toBe('1 of 3 loaded hubs match');
  });
});

describe('the row reference is a stable key and an announced control', () => {
  it('keys a row on its hub id, falling back to its position', () => {
    expect(payoutIntegrityRowKey(rows[0], 7)).toBe('hub-payable');
    expect(payoutIntegrityRowKey({ ...rows[0], agentId: null }, 7)).toBe('hub:7');
  });

  it('names the row button after the hub it opens', () => {
    expect(payoutIntegrityHubOpenLabel(rows[0])).toBe('Open hub hub-payable');
    // A row with no readable reference says so, rather than reading "Open hub null".
    expect(payoutIntegrityHubOpenLabel({ ...rows[0], agentId: null })).toBe(
      'Open hub unknown reference',
    );
  });
});

describe('the KPI strip restates the drawn tiles on facts this console holds', () => {
  const tiles = payoutIntegrityQueueTiles(summary, 'read', 5);

  it('prints the same counts the table was given', () => {
    expect(tiles.map((tile) => tile.label)).toEqual([
      'Hubs eligible',
      'Cannot be paid',
      'Unresolved payouts',
      'Destination changes',
    ]);
    expect(tiles[0].value).toBe(String(summary.payable));
    expect(tiles[1].value).toBe(String(summary.notPayable));
    // The refused tone is a semantic role, so a zero never shouts.
    expect(tiles[1].tone).toBe('risk');
  });

  it('reads the server\u2019s own unresolved-payout figure', () => {
    expect(tiles[2].value).toBe('5');
    expect(tiles[2].tone).toBe('attention');
  });

  it('prints the em dash, not 0, for a figure the payload did not carry', () => {
    const unreported = payoutIntegrityQueueTiles(summary, 'read', undefined);
    expect(unreported[2].value).toBe('\u2014');
    expect(unreported[2].tone).toBe('neutral');
    // A genuine 0 is still a figure and is printed as one.
    expect(payoutIntegrityQueueTiles(summary, 'read', 0)[2].value).toBe('0');
  });

  it('prints no hub count at all when the hub list was not read', () => {
    const unread = payoutIntegrityQueueTiles(summary, 'unreadable', 5);
    expect(unread[0].value).toBe('\u2014');
    expect(unread[1].value).toBe('\u2014');
    expect(unread[1].tone).toBe('neutral');
    // The unresolved count is the server's own and survives an unread hub list.
    expect(unread[2].value).toBe('5');
  });

  it('never invents a figure for a queue this screen does not count', () => {
    const destinationChanges = tiles[3];
    expect(destinationChanges.value).toBe('\u2014');
    expect(destinationChanges.hint).toContain('Not counted here');
    for (const tile of tiles) {
      // Nothing on this strip is a control: a tile cannot be a link or a button.
      expect(tile.value).not.toMatch(/<|>/);
    }
  });
});
