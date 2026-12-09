import { describe, expect, it } from 'vitest';
import {
  STRANDED_PAGE_SIZE,
  STRANDED_QUICK_FILTERS,
  filterStrandedRows,
  paginateStranded,
  strandedAdministrativeUnit,
  strandedAgeText,
  strandedAssignedText,
  strandedCounty,
  strandedCustodyLabel,
  strandedCustodyNote,
  strandedHasActiveFilters,
  strandedHubId,
  strandedHubName,
  strandedHubStanding,
  strandedMatchesQuick,
  strandedMatchesSearch,
  strandedOpenLabel,
  strandedPanelNote,
  strandedQueueTiles,
  strandedReference,
  strandedRowKey,
  strandedRowWindowText,
  strandedStatusLabel,
  strandedVerdict,
  strandedVerdictText,
  strandedVerdictVariant,
  summarizeStrandedQueue,
} from '../strandedBoard';
import {
  STRANDED_NOT_RECORDED,
  mapStrandedQueueItem,
  type AdminStrandedItemDto,
  type StrandedQueueViewRow,
} from '../../../../services/adminStrandedItemsApi';

// =============================================================================
// STEP 10 (GROUP H - item 9) — THE DRAWN STRANDED BOARD'S READ MODEL
// =============================================================================
// The panel beside the table is where an administrator takes an item away from a
// hub somebody may be waiting on, so the model that feeds it is asserted field by
// field:
//
//   1. the drawn `Item` column cannot be built (the DTO has no name), so the
//      reference is the row header and the row's own status rides beneath it;
//   2. the verdict has THREE states, because `releasable` and `review_required`
//      are independent server flags - a row that is neither must never be printed
//      as safe to return, and a blocked row must never borrow the drawn sentence;
//   3. a value the row does not carry prints the visible marker, never a blank;
//   4. the four KPI figures are the SERVER's totals when the read carried them,
//      and a row count that says so when it did not;
//   5. the chips and the search narrow the loaded rows only, and every row stays
//      reachable through the pager.
//
// The fixtures are built through the REAL mapper, so the mapping and the labels
// are exercised together: a change to what the server sends breaks these tests
// rather than silently changing what the board claims.
// =============================================================================

const DEFAULT_DTO: AdminStrandedItemDto = {
  item_id: 'item-1',
  status: 'awaiting_dropoff',
  county: 'Nairobi',
  administrative_unit_id: 'Kamukunji',
  agent_id: 'hub-1',
  agent_business_name: 'Kamukunji Print Hub',
  agent_status: 'suspended',
  agent_actionable: false,
  agent_found: true,
  assigned_at: '2026-12-03T08:30:00.000Z',
  assignment_age_hours: 76,
  custody: 'not_yet_received',
  custody_note: 'The hub never recorded receiving this item.',
  releasable: true,
  refusal: null,
  review_required: false,
};

/** A row exactly as the console receives it, built through the real mapper. */
function row(overrides: Partial<AdminStrandedItemDto> = {}): StrandedQueueViewRow {
  const mapped = mapStrandedQueueItem({ ...DEFAULT_DTO, ...overrides });
  if (!mapped) throw new Error('fixture did not map to a row');
  return mapped;
}

/** The three states the server can put a row in. */
function releasable() {
  return row({ item_id: 'item-ok', releasable: true, review_required: false });
}
function needsDecision() {
  return row({ item_id: 'item-held', releasable: false, review_required: true });
}
function blocked() {
  return row({ item_id: 'item-blocked', releasable: false, review_required: false });
}

describe('the drawn cells print what the row carries, and say so when it carries nothing', () => {
  it('uses the reference as the row header and the row\u2019s status beneath it', () => {
    expect(strandedReference(row())).toBe('item-1');
    expect(strandedStatusLabel(row())).toBe('Awaiting drop-off');
  });

  it('marks a reference the row does not carry instead of leaving the cell blank', () => {
    expect(strandedReference({ ...row(), itemId: '   ' })).toBe('Reference not recorded');
  });

  it('prints the hub, its standing, the unit and the county', () => {
    expect(strandedHubName(row())).toBe('Kamukunji Print Hub');
    expect(strandedHubStanding(row())).toBe('Suspended');
    expect(strandedHubId(row())).toBe('hub-1');
    expect(strandedAdministrativeUnit(row())).toBe('Kamukunji');
    expect(strandedCounty(row())).toBe('Nairobi');
  });

  it('keeps the server\u2019s own fallback for a hub record it could not read', () => {
    const unreadable = row({ agent_business_name: null, agent_found: false, agent_status: 'unknown' });
    expect(strandedHubName(unreadable)).toBe('Hub hub-1');
    expect(strandedHubStanding(unreadable)).toBe('Standing not recorded');
  });

  it('marks an absent county, unit and assignment time with the visible marker', () => {
    const sparse = row({
      county: null,
      administrative_unit_id: null,
      assigned_at: null,
      assignment_age_hours: null,
    });
    expect(strandedCounty(sparse)).toBe(STRANDED_NOT_RECORDED);
    expect(strandedAdministrativeUnit(sparse)).toBe(STRANDED_NOT_RECORDED);
    expect(strandedAssignedText(sparse)).toBe(STRANDED_NOT_RECORDED);
    // The mapper's own sentence for an age nobody recorded - never "0 hours".
    expect(strandedAgeText(sparse)).toBe('Unknown - no assignment event was recorded');
  });

  it('prints the recorded assignment time and age in the server\u2019s words', () => {
    const assigned = row();
    expect(strandedAssignedText(assigned)).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/);
    expect(strandedAgeText(assigned)).toBe('3 days 4 hours');
  });

  it('relays the custody label and the server\u2019s custody sentence verbatim', () => {
    expect(strandedCustodyLabel(row())).toBe('Not yet received at the hub');
    expect(strandedCustodyNote(row())).toBe('The hub never recorded receiving this item.');
    // Unstated custody is loud, and the sentence is the server's own fallback.
    const unstated = row({ custody: 'something_new', custody_note: '' });
    expect(strandedCustodyLabel(unstated)).toBe('Custody not reported');
    expect(strandedCustodyNote(unstated)).toContain('Treat it as unknown');
  });
});

describe('the verdict has three states, because the server\u2019s two flags are independent', () => {
  it('reads the releasable flag as safe to return', () => {
    expect(strandedVerdict(releasable())).toBe('releasable');
    expect(strandedVerdictText(releasable())).toBe('Safe to return now');
    expect(strandedVerdictVariant(releasable())).toBe('success');
  });

  it('reads a custody-review row as needing a human decision', () => {
    expect(strandedVerdict(needsDecision())).toBe('review');
    expect(strandedVerdictText(needsDecision())).toBe('Needs a human custody decision');
    expect(strandedVerdictVariant(needsDecision())).toBe('warning');
  });

  it('never prints a row the server did not release as safe to return', () => {
    expect(strandedVerdict(blocked())).toBe('blocked');
    expect(strandedVerdictText(blocked())).toBe('Cannot be returned from here');
    expect(strandedVerdictVariant(blocked())).toBe('danger');
  });

  it('quotes the server\u2019s refusal rather than paraphrasing it', () => {
    const refusal = 'A hub that has recorded receiving this item cannot be released from here.';
    const held = row({ releasable: false, review_required: true, refusal });
    expect(strandedPanelNote(held)).toBe(refusal);
  });

  it('uses the drawn sentence only where the server said the row may be returned', () => {
    expect(strandedPanelNote(releasable())).toBe(
      'The hub cannot act. Returning the item lets the system assign another hub.',
    );
    // A blocked row borrows neither the drawn sentence nor a false promise.
    expect(strandedPanelNote(blocked())).not.toContain('Returning the item lets the system');
    expect(strandedPanelNote(blocked())).toContain('Nothing is offered');
  });

  it('says an unreadable hub changes nothing, whatever the flags say', () => {
    const unreadable = row({
      agent_business_name: null,
      agent_found: false,
      agent_status: 'unknown',
      releasable: true,
    });
    expect(strandedPanelNote(unreadable)).toContain('The hub record could not be read');
    expect(strandedPanelNote(unreadable)).toContain('nothing is offered');
  });
});

describe('the KPI strip prints the server totals, and says when it counts rows', () => {
  it('prints the four drawn tiles in the drawn order', () => {
    const tiles = strandedQueueTiles(
      summarizeStrandedQueue([row()], {
        stranded: 2,
        releasable: 1,
        custodyReviewRequired: 1,
        hubs: 1,
      }),
    );
    expect(tiles.map((tile) => tile.label)).toEqual([
      'Stranded items',
      'Safe to return now',
      'Need a human decision',
      'Hubs affected',
    ]);
    expect(tiles.map((tile) => tile.value)).toEqual(['2', '1', '1', '1']);
    // Only the two states that need a person are emphasised.
    expect(tiles.map((tile) => tile.tone)).toEqual(['attention', undefined, 'risk', undefined]);
    // A server figure is not hedged.
    expect(tiles.every((tile) => tile.hint === undefined)).toBe(true);
  });

  it('prefers the server totals over the rows it could read', () => {
    const summary = summarizeStrandedQueue([row()], {
      stranded: 9,
      releasable: 4,
      custodyReviewRequired: 3,
      hubs: 2,
    });
    expect(summary).toEqual({
      stranded: 9,
      releasable: 4,
      custodyReview: 3,
      hubs: 2,
      source: 'server',
    });
  });

  it('counts the loaded rows only when the read carried no totals, and says so', () => {
    const rows = [releasable(), needsDecision(), blocked()];
    const summary = summarizeStrandedQueue(rows, null);
    expect(summary).toEqual({
      stranded: 3,
      releasable: 1,
      custodyReview: 1,
      hubs: 1,
      source: 'rows',
    });
    const tiles = strandedQueueTiles(summary);
    expect(tiles.every((tile) => tile.hint === 'counted from the loaded rows')).toBe(true);
  });

  it('counts distinct hubs, not rows', () => {
    const summary = summarizeStrandedQueue(
      [
        row({ item_id: 'a', agent_id: 'hub-1' }),
        row({ item_id: 'b', agent_id: 'hub-1' }),
        row({ item_id: 'c', agent_id: 'hub-2' }),
      ],
      null,
    );
    expect(summary.hubs).toBe(2);
    expect(summary.stranded).toBe(3);
  });
});

describe('the chips select a state this table can show, and the search scans the row', () => {
  it('prints the three drawn chips', () => {
    expect(STRANDED_QUICK_FILTERS.map((chip) => chip.label)).toEqual([
      'All',
      'Safe to return now',
      'Needs a human custody decision',
    ]);
  });

  it('puts each row in exactly one verdict chip, and every row under All', () => {
    const rows = [releasable(), needsDecision(), blocked()];
    const byChip = (key: 'all' | 'releasable' | 'review') =>
      rows.filter((candidate) => strandedMatchesQuick(candidate, key)).length;
    expect(byChip('all')).toBe(3);
    expect(byChip('releasable')).toBe(1);
    expect(byChip('review')).toBe(1);
    // The two verdict chips do not overlap.
    expect(rows.filter((candidate) => strandedMatchesQuick(candidate, 'releasable'))).not.toContainEqual(
      needsDecision(),
    );
  });

  it('matches the reference, the hub name, the hub id, the unit and the county', () => {
    const target = row();
    expect(strandedMatchesSearch(target, 'item-1')).toBe(true);
    expect(strandedMatchesSearch(target, 'kamukunji print')).toBe(true);
    expect(strandedMatchesSearch(target, 'HUB-1')).toBe(true);
    expect(strandedMatchesSearch(target, 'kamukunji')).toBe(true);
    expect(strandedMatchesSearch(target, 'nairobi')).toBe(true);
    expect(strandedMatchesSearch(target, 'item-2')).toBe(false);
    // An empty search narrows nothing.
    expect(strandedMatchesSearch(target, '   ')).toBe(true);
  });

  it('applies both drawn controls together', () => {
    const rows = [releasable(), needsDecision()];
    expect(filterStrandedRows(rows, { search: '', quick: 'all' })).toHaveLength(2);
    expect(filterStrandedRows(rows, { search: '', quick: 'review' })).toHaveLength(1);
    expect(filterStrandedRows(rows, { search: 'item-held', quick: 'releasable' })).toHaveLength(0);
    expect(filterStrandedRows(rows, { search: 'item-held', quick: 'review' })).toHaveLength(1);
  });

  it('knows when a control is narrowing the rows', () => {
    expect(strandedHasActiveFilters({ search: '', quick: 'all' })).toBe(false);
    expect(strandedHasActiveFilters({ search: '  ', quick: 'all' })).toBe(false);
    expect(strandedHasActiveFilters({ search: 'hub', quick: 'all' })).toBe(true);
    expect(strandedHasActiveFilters({ search: '', quick: 'review' })).toBe(true);
  });
});

describe('the pager slices the rows it was given and never claims more than loaded', () => {
  const rows = [row({ item_id: 'a' }), row({ item_id: 'b' }), row({ item_id: 'c' })];

  it('slices one page at a time, in the order the server sent', () => {
    const first = paginateStranded(rows, 1, 2);
    expect(first.rows.map((entry) => entry.itemId)).toEqual(['a', 'b']);
    expect([first.start, first.end, first.total, first.pageCount]).toEqual([1, 2, 3, 2]);

    const second = paginateStranded(rows, 2, 2);
    expect(second.rows.map((entry) => entry.itemId)).toEqual(['c']);
    expect([second.start, second.end]).toEqual([3, 3]);
  });

  it('clamps a page number rather than showing nothing', () => {
    expect(paginateStranded(rows, 0, 2).page).toBe(1);
    expect(paginateStranded(rows, 99, 2).page).toBe(2);
    expect(paginateStranded([], 4, 2).page).toBe(1);
  });

  it('states the row window as loaded rows, never as a queue total', () => {
    expect(strandedRowWindowText(paginateStranded(rows, 1, 2))).toBe(
      'Showing 1\u20132 of 3 loaded items',
    );
    expect(strandedRowWindowText(paginateStranded([], 1))).toBe('No loaded items to show');
    expect(STRANDED_PAGE_SIZE).toBe(25);
  });

  it('keeps a stable key and an accessible name for every row', () => {
    expect(strandedRowKey(row(), 0)).toBe('item-1');
    expect(strandedRowKey({ ...row(), itemId: '' }, 4)).toBe('stranded:4');
    expect(strandedOpenLabel(row())).toBe('Open stranded item item-1 at Kamukunji Print Hub');
  });
});



