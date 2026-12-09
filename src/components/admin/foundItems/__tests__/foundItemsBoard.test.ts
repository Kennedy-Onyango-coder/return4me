import { describe, expect, it } from 'vitest';
import {
  FOUND_ITEMS_PAGE_SIZE,
  FOUND_ITEM_NO_AGENT_TEXT,
  FOUND_ITEM_NOT_RECORDED_TEXT,
  FOUND_ITEM_UNVERIFIED_CATEGORY_TEXT,
  foundItemActionGuards,
  foundItemAgentStation,
  foundItemCategoryLabel,
  foundItemHasActiveFilters,
  foundItemMatchesQuick,
  foundItemName,
  foundItemNote,
  foundItemOpenLabel,
  foundItemQueueTiles,
  foundItemReportedDate,
  foundItemRowKey,
  foundItemStatusLabel,
  foundItemStatusVariant,
  foundItemsRowWindowText,
  paginateFoundItems,
  summarizeFoundItems,
} from '../foundItemsBoard';

// STEP 9 (Group H - item 8). The drawn Found Items table prints six facts per
// item and the panel beside it repeats them. These tests pin the rules that turn
// a dashboard row into those cells, because every one of them is a case where the
// obvious rendering is a lie:
//   * an item nobody has verified has no category - the finder's guess is not it;
//   * an item assigned to a hub the payload did not return is not "at no station",
//     it is an unreadable assignment;
//   * a status token this console cannot read must not be shown as a state that
//     lets the item be claimed;
//   * archived rows are not work in progress, so they cannot inflate the strip.

const item = (overrides: Record<string, unknown> = {}) => ({
  id: 'R4M-342KFJ',
  item_name: 'National ID Card',
  status: 'at_agent',
  verified_category_id: 'national-id',
  assigned_agent_id: 'AGT-0121',
  created_at: '2026-12-05T09:15:00.000Z',
  is_sensitive_document: true,
  flaggedForReview: false,
  ...overrides,
});

describe('Found Items — the Category cell never prints a guess as the category', () => {
  it('prints the verified category name from the loaded category list', () => {
    expect(foundItemCategoryLabel(item(), { 'national-id': 'National ID' })).toBe('National ID');
  });

  it('states that the category is unverified when nothing is verified yet', () => {
    const guessOnly = item({ verified_category_id: null, finder_selected_category_id: 'phones', suggested_category_id: 'phones' });
    expect(foundItemCategoryLabel(guessOnly, { phones: 'Phones' })).toBe(
      FOUND_ITEM_UNVERIFIED_CATEGORY_TEXT,
    );
  });

  it('prints the verified id when the loaded list cannot name it, never "Not recorded"', () => {
    expect(foundItemCategoryLabel(item(), {})).toBe('national-id');
  });
});

describe('Found Items — the Agent station cell', () => {
  it('resolves the hub the row is assigned to, by id', () => {
    expect(
      foundItemAgentStation(item(), { 'AGT-0121': 'Starehe Stationers' }),
    ).toBe('Starehe Stationers');
  });

  it('says an assignment exists but cannot be read when the hub is not in the payload', () => {
    // The id IS recorded; the hub is not in this snapshot. An empty cell would
    // read as "no station", which is a different, false statement.
    expect(foundItemAgentStation(item(), {})).toBe(FOUND_ITEM_NO_AGENT_TEXT);
  });

  it('says the same for a row with no assignment at all', () => {
    expect(foundItemAgentStation(item({ assigned_agent_id: null }), {})).toBe(
      FOUND_ITEM_NO_AGENT_TEXT,
    );
  });
});

describe('Found Items — the Status cell', () => {
  it('prints the drawing\u2019s words for each known state', () => {
    expect(foundItemStatusLabel(item({ status: 'awaiting_dropoff' }))).toBe('Awaiting drop-off');
    expect(foundItemStatusLabel(item({ status: 'at_agent' }))).toBe('At agent station');
    expect(foundItemStatusLabel(item({ status: 'claimed' }))).toBe('Claimed');
    expect(foundItemStatusLabel(item({ status: 'legal_hold' }))).toBe('Legal hold');
    expect(foundItemStatusLabel(item({ status: 'suspected_stolen' }))).toBe('Suspected stolen');
    expect(foundItemStatusLabel(item({ status: 'expired' }))).toBe('Expired');
  });

  it('prints an unreadable token as words, never as a state that can be claimed', () => {
    expect(foundItemStatusLabel(item({ status: 'verified' }))).toBe('verified');
    expect(foundItemStatusLabel(item({ status: 'awaiting_review' }))).toBe('awaiting review');
    expect(foundItemStatusVariant(item({ status: 'verified' }))).toBe('neutral');
  });

  it('reserves the success tone for the two recoverable states', () => {
    expect(foundItemStatusVariant(item({ status: 'at_agent' }))).toBe('success');
    expect(foundItemStatusVariant(item({ status: 'claimed' }))).toBe('success');
    expect(foundItemStatusVariant(item({ status: 'legal_hold' }))).toBe('danger');
    expect(foundItemStatusVariant(item({ status: 'awaiting_dropoff' }))).toBe('warning');
  });

  it('says the status is not recorded rather than printing an empty cell', () => {
    expect(foundItemStatusLabel(item({ status: null }))).toBe('Status not recorded');
  });
});

describe('Found Items — the Item cell and the reported date', () => {
  it('prints the finder\u2019s item name, then the reported document type', () => {
    expect(foundItemName(item())).toBe('National ID Card');
    expect(foundItemName(item({ item_name: null, reported_document_type: 'Driving licence' }))).toBe(
      'Driving licence',
    );
  });

  it('never borrows the verified person name for an item cell', () => {
    const onlyPersonName = item({ item_name: null, reported_document_type: null, verified_name: 'JOHN KAMAU' });
    expect(foundItemName(onlyPersonName)).not.toContain('JOHN');
    expect(foundItemName(onlyPersonName)).toBe('Item name not recorded');
  });

  it('prints a date, and says so when there is no readable one', () => {
    expect(foundItemReportedDate(item())).toMatch(/\d/);
    expect(foundItemReportedDate(item())).not.toContain('Invalid');
    expect(foundItemReportedDate(item({ created_at: 'not-a-date' }))).toBe(
      FOUND_ITEM_NOT_RECORDED_TEXT,
    );
    expect(foundItemReportedDate(item({ created_at: null }))).toBe(FOUND_ITEM_NOT_RECORDED_TEXT);
  });
});

describe('Found Items — the drawn chip row', () => {
  it('matches exactly the row state each chip names', () => {
    expect(foundItemMatchesQuick(item({ status: 'at_agent' }), 'at-agent')).toBe(true);
    expect(foundItemMatchesQuick(item({ status: 'claimed' }), 'at-agent')).toBe(false);
    expect(foundItemMatchesQuick(item({ status: 'legal_hold' }), 'legal-hold')).toBe(true);
    expect(foundItemMatchesQuick(item({ status: 'claimed' }), 'claimed')).toBe(true);
    expect(foundItemMatchesQuick(item({ flaggedForReview: true }), 'flagged')).toBe(true);
  });

  it('lets All (and any stale value) match every row', () => {
    expect(foundItemMatchesQuick(item({ status: 'expired' }), 'all')).toBe(true);
    expect(foundItemMatchesQuick(item({ status: 'expired' }), 'not-a-chip' as never)).toBe(true);
  });
});

describe('Found Items — the action guards mirror the full record', () => {
  it('refuses archive once a hub holds the item', () => {
    expect(
      foundItemActionGuards(item({ status: 'awaiting_dropoff', assigned_agent_id: null })).canArchive,
    ).toBe(true);
    expect(foundItemActionGuards(item({ status: 'at_agent' })).canArchive).toBe(false);
    expect(
      foundItemActionGuards(item({ status: 'awaiting_dropoff', assigned_agent_id: 'AGT-1' })).canArchive,
    ).toBe(false);
  });

  it('refuses withdrawal for claimed, stolen and held rows', () => {
    expect(foundItemActionGuards(item({ status: 'at_agent' })).canWithdraw).toBe(true);
    expect(foundItemActionGuards(item({ status: 'claimed' })).canWithdraw).toBe(false);
    expect(foundItemActionGuards(item({ status: 'suspected_stolen' })).canWithdraw).toBe(false);
    expect(foundItemActionGuards(item({ status: 'legal_hold' })).canWithdraw).toBe(false);
  });

  it('offers Clear hold instead of both flags for a held row', () => {
    const held = foundItemActionGuards(item({ status: 'legal_hold' }));
    expect(held.canClearHold).toBe(true);
    expect(held.canFlagStolen).toBe(false);
    expect(held.canPlaceLegalHold).toBe(false);
  });

  it('offers Restore, and not Archive, for an archived row', () => {
    const archived = foundItemActionGuards(item({ archived_at: '2026-12-06T10:00:00.000Z' }));
    expect(archived.canRestore).toBe(true);
    expect(archived.canArchive).toBe(false);
    expect(archived.canWithdraw).toBe(false);
  });
});

describe('Found Items — the note under the panel facts', () => {
  it('prints the drawn sentence for a sensitive document (the DTO default)', () => {
    expect(foundItemNote(item())).toContain('Sensitive document');
  });

  it('does not promise a photograph for a row the server does not treat as sensitive', () => {
    const note = foundItemNote(item({ is_sensitive_document: false }));
    expect(note).not.toContain('Sensitive');
    expect(note).toContain('retained');
  });
});

describe('Found Items — paging, the footer strip and the row control', () => {
  it('slices the loaded rows and reports the window it is showing', () => {
    const rows = Array.from({ length: FOUND_ITEMS_PAGE_SIZE + 2 }, (_, index) => item({ id: `I-${index}` }));
    const first = paginateFoundItems(rows, 1);
    expect(first.rows).toHaveLength(FOUND_ITEMS_PAGE_SIZE);
    expect(first.pageCount).toBe(2);
    expect(first.start).toBe(1);
    expect(first.end).toBe(FOUND_ITEMS_PAGE_SIZE);

    const second = paginateFoundItems(rows, 2);
    expect(second.rows).toHaveLength(2);
    expect(second.start).toBe(FOUND_ITEMS_PAGE_SIZE + 1);
    expect(second.end).toBe(FOUND_ITEMS_PAGE_SIZE + 2);
  });

  it('clamps a page that does not exist and never divides by zero', () => {
    expect(paginateFoundItems([], 4).page).toBe(1);
    expect(paginateFoundItems([], 4).rows).toEqual([]);
    expect(paginateFoundItems([item()], 0).page).toBe(1);
    expect(paginateFoundItems([item()], 99).page).toBe(1);
    expect(paginateFoundItems([item()], Number.NaN).page).toBe(1);
  });

  it('says "loaded", because the payload carries no server total', () => {
    expect(foundItemsRowWindowText(paginateFoundItems([item(), item({ id: 'B' })], 1))).toBe(
      'Showing 1\u20132 of 2 loaded items',
    );
    expect(foundItemsRowWindowText(paginateFoundItems([], 1))).toBe('No loaded items to show');
  });

  it('names the row control by the reference AND the item it selects', () => {
    expect(foundItemOpenLabel(item())).toBe(
      'Open found item R4M-342KFJ: National ID Card',
    );
    expect(foundItemRowKey(item(), 0)).toBe('R4M-342KFJ');
    expect(foundItemRowKey({}, 3)).toBe('item:3');
  });

  it('knows when the drawn card is narrowing anything at all', () => {
    const neutral = {
      search: '',
      quick: 'all' as const,
      status: 'all',
      flag: 'all',
      archive: 'active',
      category: 'all',
    };
    expect(foundItemHasActiveFilters(neutral)).toBe(false);
    expect(foundItemHasActiveFilters({ ...neutral, search: 'id' })).toBe(true);
    expect(foundItemHasActiveFilters({ ...neutral, quick: 'flagged' })).toBe(true);
    expect(foundItemHasActiveFilters({ ...neutral, archive: 'archived' })).toBe(true);
    expect(foundItemHasActiveFilters({ ...neutral, category: 'phones' })).toBe(true);
    expect(foundItemHasActiveFilters({ ...neutral, status: 'at_agent' })).toBe(true);
    expect(foundItemHasActiveFilters({ ...neutral, flag: 'flagged' })).toBe(true);
  });
});

describe('Found Items — the KPI strip counts work in progress only', () => {
  it('counts active rows and their hub / flag / hold sub-states', () => {
    const summary = summarizeFoundItems([
      item({ status: 'at_agent', flaggedForReview: true }),
      item({ id: 'B', status: 'legal_hold' }),
      item({ id: 'C', status: 'awaiting_dropoff' }),
    ]);
    expect(summary.loaded).toBe(3);
    expect(summary.inOperations).toBe(3);
    expect(summary.atAgentStation).toBe(1);
    expect(summary.flagged).toBe(1);
    expect(summary.legalHold).toBe(1);
  });

  it('does not count archived or withdrawn rows as operations', () => {
    const summary = summarizeFoundItems([
      item({ status: 'at_agent' }),
      item({ id: 'B', status: 'at_agent', archived_at: '2026-12-06T10:00:00.000Z' }),
      item({ id: 'C', status: 'at_agent', withdrawn_at: '2026-12-06T10:00:00.000Z' }),
    ]);
    expect(summary.loaded).toBe(3);
    expect(summary.inOperations).toBe(1);
    expect(summary.atAgentStation).toBe(1);
  });

  it('states the four drawn tiles in the drawing\u2019s order', () => {
    const tiles = foundItemQueueTiles(summarizeFoundItems([item()]));
    expect(tiles.map((tile) => tile.label)).toEqual([
      'Items in operations',
      'At agent station',
      'Flagged',
      'Legal hold',
    ]);
    expect(tiles.every((tile) => typeof tile.value === 'string')).toBe(true);
  });
});


