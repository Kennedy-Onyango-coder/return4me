import { describe, expect, it } from 'vitest';
import {
  CATEGORY_CHIPS,
  CATEGORY_EMPTY_VALUE,
  CATEGORY_FILTER_SCOPE_NOTE,
  CATEGORY_SORTS,
  categoryBoardRows,
  categoryCanonicalNote,
  categoryClueStyleLabel,
  categoryDeleteBlockedNote,
  categoryFeeText,
  categoryHasActiveFilters,
  categoryProposalInTaxonomy,
  categoryProposalSourceLabel,
  categoryProposalSubmittedAt,
  categoryRowFeeText,
  categoryRowIdText,
  categoryRowItemsText,
  categoryRowName,
  categoryRowSensitiveLabel,
  categoryRowStateLabel,
  categoryRowStateTone,
  categoryRowWindowText,
  categoryTiles,
  filterCategoryRows,
  formatKes,
  paginateCategoryRows,
  selectCategoryRow,
  sortCategoryRows,
  type AdminCategoryRow,
  type CategoryBoardRow,
  type CategoryProposalRow,
} from '../categoriesBoard';

// =============================================================================
// STEP 14 (GROUP H - item 13) - THE CATEGORIES & FEES READ MODEL
// =============================================================================
// These tests exercise the PURE board model the drawn board is built from, with
// fixtures that mirror the records `GET /api/admin/categories` actually serves:
// Postgres `numeric` columns arrive as strings, `item_count` and `is_canonical`
// are derived server-side, and a category is priced either by the fee engine
// (base + complexity + processing allowance) or by a flat admin override.
//
// The four rows are the drawing's own (National ID Card / Phones / Stationery /
// a `Stationery` proposal), so every expectation below can be read against the
// artboard it came from.
// =============================================================================

const nationalId: AdminCategoryRow = {
  id: 'national-id-card',
  name_en: 'National ID Card',
  total_fee: '300.00',
  is_sensitive_document: true,
  is_active: true,
  item_count: 212,
  is_canonical: true,
  base_fee: '150.00',
  complexity_fee: '100.00',
  delay_fee: '50.00',
  ceiling_percent: '10.00',
  replacement_value_reference: '1500.00',
  public_clue_style: 'national_id',
  is_admin_modified: false,
  elevated_review: false,
};

const phones: AdminCategoryRow = {
  id: 'phones',
  name_en: 'Phones',
  is_sensitive_document: false,
  is_active: true,
  item_count: 168,
  is_canonical: true,
  base_fee: 150,
  complexity_fee: 100,
  delay_fee: 50,
  ceiling_percent: 10,
  replacement_value_reference: 0,
  public_clue_style: 'generic',
  is_admin_modified: false,
};

const stationery: AdminCategoryRow = {
  id: 'stationery',
  name_en: 'Stationery',
  total_fee: '300.00',
  finder_share: '99.00',
  agent_share: '75.00',
  platform_share: '126.00',
  is_sensitive_document: false,
  is_active: false,
  item_count: 0,
  is_canonical: false,
  base_fee: '150.00',
  complexity_fee: '100.00',
  delay_fee: '50.00',
  ceiling_percent: '10.00',
  replacement_value_reference: '0.00',
  public_clue_style: 'card',
  is_admin_modified: true,
  elevated_review: true,
};

const proposal: CategoryProposalRow = {
  id: 'PROP-01',
  proposed_name: 'Stationery',
  description: 'Reporters keep asking for a stationery bucket.',
  source_role: 'finder',
  source_item_id: 'R4M-342KFJ',
  submitted_at: '2026-12-01T09:00:00.000Z',
  status: 'pending',
};

const categories = [nationalId, phones, stationery];
const proposals = [proposal];

const rowOf = (key: string, rows: CategoryBoardRow[] = categoryBoardRows(categories, proposals)) => {
  const found = rows.find((row) => row.key === key);
  if (!found) throw new Error(`fixture row ${key} is missing`);
  return found;
};

describe('categoryBoardRows: the drawn row list', () => {
  it('lists every category in the server order, then the visible proposals', () => {
    const rows = categoryBoardRows(categories, proposals);
    expect(rows.map((row) => row.kind)).toEqual(['category', 'category', 'category', 'proposal']);
    expect(rows.map((row) => row.key)).toEqual([
      'category:national-id-card',
      'category:phones',
      'category:stationery',
      'proposal:PROP-01',
    ]);
  });

  it('drops a rejected proposal: a decision is not a queue', () => {
    const rows = categoryBoardRows(categories, [{ ...proposal, id: 'PROP-02', status: 'rejected' }]);
    expect(rows.filter((row) => row.kind === 'proposal')).toHaveLength(0);
  });

  it('keeps an approved proposal (it still needs to become a priced category)', () => {
    const rows = categoryBoardRows(categories, [{ ...proposal, status: 'approved' }]);
    expect(rows.filter((row) => row.kind === 'proposal')).toHaveLength(1);
  });

  it('counts every suggestion for the SAME proposed name, whatever its status', () => {
    const rows = categoryBoardRows(categories, [
      proposal,
      { ...proposal, id: 'PROP-02', proposed_name: '  stationery ' , status: 'rejected' },
      { ...proposal, id: 'PROP-03', proposed_name: 'Stationery', status: 'approved' },
    ]);
    const visible = rows.find((row) => row.key === 'proposal:PROP-01');
    expect(visible && visible.kind === 'proposal' ? visible.suggestionCount : 0).toBe(3);
  });

  it('survives no categories and no proposals without inventing a row', () => {
    expect(categoryBoardRows([], [])).toEqual([]);
  });
});

describe('row vocabulary: what each drawn cell prints', () => {
  it('prints the fee a NEW item would lock, through the same fee engine', () => {
    // Engine mode with the Admin-owned reference configured: raw = 150 + 100 + 50
    // = 300, then capped at 10% of the KES 1,500 reference = 150. The engine's
    // ceiling is the authority, and the board prints what it says.
    expect(categoryRowFeeText(rowOf('category:national-id-card'))).toBe('KES 150');
    // Engine mode with no reference: nothing to cap against, so the raw fee stands.
    expect(categoryRowFeeText(rowOf('category:phones'))).toBe('KES 300');
    // Flat admin override: the stored total, verbatim.
    expect(categoryRowFeeText(rowOf('category:stationery'))).toBe('KES 300');
  });

  it('leaves a proposal fee and item count empty instead of printing a zero', () => {
    const proposalRow = rowOf('proposal:PROP-01');
    expect(categoryRowFeeText(proposalRow)).toBe(CATEGORY_EMPTY_VALUE);
    expect(categoryRowItemsText(proposalRow)).toBe(CATEGORY_EMPTY_VALUE);
    expect(categoryRowIdText(proposalRow)).toBe(CATEGORY_EMPTY_VALUE);
  });

  it('prints a category id and item count verbatim', () => {
    const row = rowOf('category:national-id-card');
    expect(categoryRowIdText(row)).toBe('national-id-card');
    expect(categoryRowItemsText(row)).toBe('212');
  });

  it('states sensitivity in words, and says so when the payload did not carry it', () => {
    expect(categoryRowSensitiveLabel(rowOf('category:national-id-card'))).toBe('Yes');
    expect(categoryRowSensitiveLabel(rowOf('category:phones'))).toBe('No');
    expect(categoryRowSensitiveLabel(rowOf('proposal:PROP-01'))).toBe(CATEGORY_EMPTY_VALUE);
  });

  it('states the lifecycle state, including the proposal states', () => {
    expect(categoryRowStateLabel(rowOf('category:national-id-card'))).toBe('Active');
    expect(categoryRowStateLabel(rowOf('category:stationery'))).toBe('Inactive');
    expect(categoryRowStateLabel(rowOf('proposal:PROP-01'))).toBe('Pending proposal');
    expect(
      categoryRowStateLabel(rowOf('proposal:PROP-01', categoryBoardRows(categories, [{ ...proposal, status: 'approved' }]))),
    ).toBe('Approved proposal');
  });

  it('gives each state its own tone so the pill can never be read as its opposite', () => {
    expect(categoryRowStateTone(rowOf('category:national-id-card'))).toBe('active');
    expect(categoryRowStateTone(rowOf('category:stationery'))).toBe('inactive');
    expect(categoryRowStateTone(rowOf('proposal:PROP-01'))).toBe('proposal');
  });

  it('never renders an empty name', () => {
    const nameless = categoryBoardRows([{ id: 'x', name_en: '' }], []);
    expect(categoryRowName(nameless[0])).toBe('Name not recorded');
  });
});

describe('money', () => {
  it('drops the .00 a whole shilling does not need and keeps real decimals', () => {
    expect(formatKes(300)).toBe('KES 300');
    expect(formatKes(300.5)).toBe('KES 300.50');
    expect(formatKes(0)).toBe('KES 0');
  });

  it('prints an em dash, never KES 0, when there is no figure at all', () => {
    expect(formatKes(null)).toBe(CATEGORY_EMPTY_VALUE);
    expect(formatKes(undefined)).toBe(CATEGORY_EMPTY_VALUE);
    expect(formatKes(Number.NaN)).toBe(CATEGORY_EMPTY_VALUE);
  });

  it('prices a row with no fee fields at 0 through the engine, not through a guess', () => {
    // The engine is the authority: no base/complexity/processing means KES 0, and
    // the board prints what the engine says rather than inventing a dash.
    expect(categoryFeeText({ id: 'empty', name_en: 'Empty' })).toBe('KES 0');
  });
});

describe('the card filters narrow the rows in hand', () => {
  it('offers the drawing’s four chips, in its order', () => {
    expect(CATEGORY_CHIPS.map((chip) => chip.label)).toEqual([
      'All',
      'Active',
      'Inactive',
      'Pending proposal',
    ]);
  });

  it('All shows every row, proposals included', () => {
    const rows = categoryBoardRows(categories, proposals);
    expect(filterCategoryRows(rows, { search: '', chip: 'all' })).toHaveLength(4);
  });

  it('Active and Inactive are the is_active column, and they exclude proposals', () => {
    const rows = categoryBoardRows(categories, proposals);
    expect(filterCategoryRows(rows, { search: '', chip: 'active' }).map((row) => row.key)).toEqual([
      'category:national-id-card',
      'category:phones',
    ]);
    expect(filterCategoryRows(rows, { search: '', chip: 'inactive' }).map((row) => row.key)).toEqual([
      'category:stationery',
    ]);
  });

  it('Pending proposal shows only the proposals', () => {
    const rows = categoryBoardRows(categories, proposals);
    expect(filterCategoryRows(rows, { search: '', chip: 'proposal' }).map((row) => row.key)).toEqual([
      'proposal:PROP-01',
    ]);
  });

  it('searches the name and the id, and never a fee', () => {
    const rows = categoryBoardRows(categories, proposals);
    expect(filterCategoryRows(rows, { search: 'national', chip: 'all' })).toHaveLength(1);
    expect(filterCategoryRows(rows, { search: 'PHONES', chip: 'all' })).toHaveLength(1);
    expect(filterCategoryRows(rows, { search: '300', chip: 'all' })).toHaveLength(0);
  });

  it('searches a proposal’s own words (name, description, reporter role)', () => {
    const rows = categoryBoardRows(categories, proposals);
    expect(filterCategoryRows(rows, { search: 'stationery bucket', chip: 'all' })).toHaveLength(1);
    expect(filterCategoryRows(rows, { search: 'finder', chip: 'proposal' })).toHaveLength(1);
  });

  it('treats an all-spaces search as no search at all', () => {
    const rows = categoryBoardRows(categories, proposals);
    expect(filterCategoryRows(rows, { search: '   ', chip: 'all' })).toHaveLength(4);
  });

  it('knows when a filter is actually active', () => {
    expect(categoryHasActiveFilters({ search: '', chip: 'all' })).toBe(false);
    expect(categoryHasActiveFilters({ search: 'x', chip: 'all' })).toBe(true);
    expect(categoryHasActiveFilters({ search: '', chip: 'active' })).toBe(true);
    expect(categoryHasActiveFilters({ search: '', chip: 'all' }, 'fee-desc')).toBe(true);
    expect(CATEGORY_FILTER_SCOPE_NOTE).toContain('Only Refresh asks the server again');
  });
});

describe('the drawn select’s slot orders the rows', () => {
  const rows = categoryBoardRows(categories, proposals);

  it('declares the four orders the rows actually support', () => {
    expect(CATEGORY_SORTS.map((option) => option.key)).toEqual([
      'canonical',
      'fee-desc',
      'items-desc',
      'name',
    ]);
  });

  it('canonical is the server’s own order and changes nothing', () => {
    expect(sortCategoryRows(rows, 'canonical').map((row) => row.key)).toEqual(rows.map((row) => row.key));
  });

  it('sorts by items held, high to low, with the proposal last', () => {
    expect(sortCategoryRows(rows, 'items-desc').map((row) => row.key)).toEqual([
      'category:national-id-card',
      'category:phones',
      'category:stationery',
      'proposal:PROP-01',
    ]);
  });

  it('sorts by name A to Z', () => {
    expect(sortCategoryRows(rows, 'name').map((row) => categoryRowName(row))).toEqual([
      'National ID Card',
      'Phones',
      'Stationery',
      'Stationery',
    ]);
  });

  it('never mutates the array it was given', () => {
    const original = rows.map((row) => row.key);
    sortCategoryRows(rows, 'name');
    expect(rows.map((row) => row.key)).toEqual(original);
  });
});

describe('the KPI strip counts what the read returned', () => {
  it('states the counts and says they are counts of THIS read', () => {
    const tiles = categoryTiles(categories, proposals);
    expect(tiles.map((tile) => tile.label)).toEqual([
      'Categories',
      'Sensitive documents',
      'Pending proposals',
      'Most common customer fee',
    ]);
    expect(tiles[0].value).toBe('3');
    expect(tiles[0].hint).toBe('in this read');
    expect(tiles[1].value).toBe('1');
    expect(tiles[1].hint).toBe('of the 3 loaded');
    expect(tiles[2].value).toBe('1');
    expect(tiles[2].tone).toBe('attention');
  });

  it('reports the most common locked fee, and how many rows it was counted from', () => {
    const tiles = categoryTiles(categories, proposals);
    // phones 300 (no cap) and stationery 300 (flat) against national-id-card 150
    // (capped), so 300 is the mode and it was counted from two of the three rows.
    expect(tiles[3].value).toBe('KES 300');
    expect(tiles[3].hint).toBe('2 of 3 priced categories');
  });

  it('prints an em dash instead of a fee when nothing in the read is priced', () => {
    const tiles = categoryTiles([], []);
    expect(tiles[3].value).toBe(CATEGORY_EMPTY_VALUE);
    expect(tiles[3].hint).toBe('no priced category in this read');
    // No pending proposal is not an attention state.
    expect(tiles[2].tone).toBe('neutral');
  });
});

describe('paging the rows this read returned', () => {
  const rows = categoryBoardRows(categories, proposals);

  it('windows the rows and says exactly what the window is', () => {
    const page = paginateCategoryRows(rows, 1, 2);
    expect(page.rows.map((row) => row.key)).toEqual(['category:national-id-card', 'category:phones']);
    expect(page.pageCount).toBe(2);
    expect(page.start).toBe(1);
    expect(page.end).toBe(2);
    expect(categoryRowWindowText(page)).toBe('1\u20132 of 4 rows this read returned');
  });

  it('clamps a page number past the end instead of showing nothing', () => {
    const page = paginateCategoryRows(rows, 99, 3);
    expect(page.page).toBe(2);
    expect(page.rows).toHaveLength(1);
    expect(categoryRowWindowText(page)).toBe('4\u20134 of 4 rows this read returned');
  });

  it('says "No rows to show" for an empty list, never "0 of 0"', () => {
    expect(categoryRowWindowText(paginateCategoryRows([], 1, 10))).toBe('No rows to show');
  });
});

describe('selection is tri-valued', () => {
  const rows = categoryBoardRows(categories, proposals);

  it('opens the FIRST row when nobody has chosen (the drawn state)', () => {
    expect(selectCategoryRow(rows, undefined).id).toBe('category:national-id-card');
  });

  it('closes the panel when the operator closed it', () => {
    expect(selectCategoryRow(rows, null)).toEqual({ id: null, row: null });
  });

  it('opens the chosen row', () => {
    expect(selectCategoryRow(rows, 'category:phones').id).toBe('category:phones');
  });

  it('falls back to the first row when the chosen one is no longer on the page', () => {
    expect(selectCategoryRow(rows, 'category:gone').id).toBe('category:national-id-card');
  });

  it('opens nothing when there are no rows at all', () => {
    expect(selectCategoryRow([], undefined)).toEqual({ id: null, row: null });
  });
});

describe('the panel’s statements about delete and the record', () => {
  it('says why a category holding items cannot be deleted, with the count', () => {
    expect(categoryDeleteBlockedNote(nationalId)).toBe(
      'Cannot delete: 212 items are categorised under it.',
    );
    expect(categoryDeleteBlockedNote({ ...nationalId, item_count: 1 })).toBe(
      'Cannot delete: 1 item is categorised under it.',
    );
    expect(categoryDeleteBlockedNote(stationery)).toBeNull();
  });

  it('says why a canonical category has no delete, and stays silent otherwise', () => {
    expect(categoryCanonicalNote(nationalId)).toContain('can never be deleted');
    expect(categoryCanonicalNote(stationery)).toBeNull();
  });

  it('labels the document-number clue style, and falls back to the raw value', () => {
    expect(categoryClueStyleLabel('national_id')).toBe('National ID \u2014 first 2 characters');
    expect(categoryClueStyleLabel('future_style')).toBe('future_style');
    expect(categoryClueStyleLabel(null)).toBe(CATEGORY_EMPTY_VALUE);
  });
});

describe('a proposal in the same panel', () => {
  it('names who suggested it, in the console’s own words', () => {
    expect(categoryProposalSourceLabel(proposal)).toBe('Finder');
    expect(categoryProposalSourceLabel({ ...proposal, source_role: 'agent' })).toBe('Assigned Agent');
  });

  it('prints the submitted time, or says it was not recorded', () => {
    expect(categoryProposalSubmittedAt(proposal)).not.toBe('Not recorded');
    expect(categoryProposalSubmittedAt({ ...proposal, submitted_at: null })).toBe('Not recorded');
    expect(categoryProposalSubmittedAt({ ...proposal, submitted_at: 'not-a-date' })).toBe('Not recorded');
  // `toLocaleString` initialises the ICU locale table on first use, which takes
  // seconds on a Node build without full ICU. The assertion is about the WORDS, not
  // the clock, so this one test is given room to finish instead of racing a 5s default.
  }, 30000);

  it('knows when an approved proposal is already in the live taxonomy', () => {
    expect(categoryProposalInTaxonomy(proposal, categories)).toBe(true);
    expect(categoryProposalInTaxonomy({ ...proposal, proposed_name: 'Stationery Box' }, categories)).toBe(false);
    expect(categoryProposalInTaxonomy({ ...proposal, proposed_name: '   ' }, categories)).toBe(false);
  });
});



