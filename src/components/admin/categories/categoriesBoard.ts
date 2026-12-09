// STEP 14 (GROUP H - item 13, Categories & Fees) - THE DRAWN BOARD'S READ MODEL.
//
// The drawing (reference/jsx/AdminOps--categories-fees.tsx) is ONE board: a
// four-tile KPI strip, a filter card (search + four chips + a select + an action),
// a six-column table with its footer strip, and a 300px panel for the selected
// row. The live console had no board at all: a nine-column table
// (ID / Name / New Item Fee / Finder share / Agent share / Platform share /
// Sensitive / Items / Actions) whose every row carried Edit, Deactivate and
// Delete, with a separate card above it for Finder/Agent proposals.
//
// WHAT THIS FILE IS
//   The board's READ MODEL and nothing else: the row vocabulary, the chip
//   vocabulary, the search/sort/paging predicates, the tiles, the row-window text
//   and the tri-valued selection. Every function is pure, takes what it needs as
//   an argument and returns a value, so the whole board can be reasoned about (and
//   tested) without React, a fetch or a browser.
//
// WHAT IT DELIBERATELY DOES NOT DO
//   * It issues no request. The categories read is ONE call to
//     GET /api/admin/categories (`db.getCategoriesWithUsage`), which returns the
//     complete record plus `item_count` and the derived `is_canonical`; the
//     proposals read is GET /api/admin/category-proposals?status=all.
//   * It never invents a total. The endpoint has no pagination and no `total`, so
//     every count here is a count of the rows this read RETURNED, and the copy says
//     so rather than implying the database figure.
//   * It never decides a price. `categoryLockedPricing` delegates to the SAME
//     `resolveItemLockedPricing` the server prices a new item with, so the board can
//     never show a fee the fee engine would not charge.
import type { AdminKpiItem } from '../shared/AdminKpiStrip';
import { resolveItemLockedPricing } from '../../../services/feeEngine';

/**
 * The admin category record, as `GET /api/admin/categories` serves it.
 *
 * Typed by the fields this board reads, not by the whole row: the endpoint
 * serializes the complete `categories` row, and a board that spread that row into
 * a cell would print a column the drawing never asked for (and leak the Recovery
 * Fee Engine's internals into a table). Numeric columns arrive as Postgres
 * `numeric` strings, so every fee is parsed at the point of display.
 */
export interface AdminCategoryRow {
  id: string;
  name_en: string;
  total_fee?: number | string | null;
  finder_share?: number | string | null;
  agent_share?: number | string | null;
  platform_share?: number | string | null;
  is_sensitive_document?: boolean | null;
  is_admin_modified?: boolean | null;
  is_active?: boolean | null;
  item_count?: number | null;
  is_canonical?: boolean | null;
  base_fee?: number | string | null;
  complexity_fee?: number | string | null;
  delay_fee?: number | string | null;
  ceiling_percent?: number | string | null;
  replacement_value_reference?: number | string | null;
  public_clue_style?: string | null;
  elevated_review?: boolean | null;
}

/** One Finder/Agent suggestion, as `GET /api/admin/category-proposals` serves it. */
export interface CategoryProposalRow {
  id: string;
  proposed_name: string;
  description?: string | null;
  source_role?: string | null;
  source_item_id?: string | null;
  submitted_at?: string | null;
  status?: string | null;
}

/**
 * One row of the drawn table. The drawing's own fourth row is
 * `Stationery (proposal)` with a `Pending proposal` pill, so a proposal IS a row
 * of this table - which is why the old separate proposals card is not reproduced
 * as a second list of the same thing.
 */
export type CategoryBoardRow =
  | { kind: 'category'; key: string; category: AdminCategoryRow }
  | { kind: 'proposal'; key: string; proposal: CategoryProposalRow; suggestionCount: number };

/** The drawn chips, in drawing order (`All` is the default). */
export type CategoryChipKey = 'all' | 'active' | 'inactive' | 'proposal';

export const CATEGORY_CHIPS: readonly { key: CategoryChipKey; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'active', label: 'Active' },
  { key: 'inactive', label: 'Inactive' },
  { key: 'proposal', label: 'Pending proposal' },
];

/**
 * The drawn `Period` select's slot.
 *
 * WHY IT IS A SORT AND NOT A PERIOD: the `categories` table has no timestamp
 * column at all (src/db/schema.ts:50-120), so there is no period a category row
 * could be placed in - a `Last 30 days` option would silently select everything.
 * The slot therefore carries the one discrete choice these rows really support.
 */
export type CategorySortKey = 'canonical' | 'fee-desc' | 'items-desc' | 'name';

export const CATEGORY_SORTS: readonly { key: CategorySortKey; label: string }[] = [
  { key: 'canonical', label: 'Server order' },
  { key: 'fee-desc', label: 'Customer fee, high to low' },
  { key: 'items-desc', label: 'Items held, high to low' },
  { key: 'name', label: 'Name, A to Z' },
];

/** Rows per page for the LOCAL window over the rows this read returned. */
export const CATEGORY_PAGE_SIZE_OPTIONS: readonly number[] = [10, 25, 50];
export const CATEGORY_DEFAULT_PAGE_SIZE = 10;

/**
 * The card's scope statement. Two control classes meet on this card and the
 * operator has to be able to tell them apart at a glance: the chips/search/sort
 * narrow rows already in hand, while `Refresh` asks the server again.
 */
export const CATEGORY_FILTER_SCOPE_NOTE =
  'Search, chips, sort and paging narrow the categories and proposals this read returned. Only Refresh asks the server again.';

/** A missing figure prints an em dash, never a zero and never an empty cell. */
export const CATEGORY_EMPTY_VALUE = '\u2014';

// -----------------------------------------------------------------------------
// MONEY
// -----------------------------------------------------------------------------
/** The category's own numeric column, or null when the payload did not carry one. */
export function categoryAmount(value: number | string | null | undefined): number | null {
  if (value === null || value === undefined || value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

/**
 * `KES 300` for a whole shilling, `KES 300.50` otherwise.
 *
 * The drawing prints `300`; the console's own helper printed `KES 300.00`
 * everywhere. Whole amounts lose the `.00` because the drawn Customer-fee column
 * is 95px of a 736px card, and `.00` on every row is three characters of a column
 * the fee has to share with its currency.
 */
export function formatKes(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return CATEGORY_EMPTY_VALUE;
  const rounded = Math.round(value * 100) / 100;
  const text = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2);
  return `KES ${text}`;
}

/**
 * What a NEW item in this category would lock as, computed by the fee engine.
 *
 * `null` means the engine could not price the row at all (a malformed record);
 * the board then prints an em dash instead of a zero, because a `KES 0` would read
 * as "free" rather than as "not recorded".
 */
export function categoryLockedPricing(category: AdminCategoryRow): {
  totalFee: number;
  finderShare: number;
  agentShare: number;
  platformShare: number;
} | null {
  try {
    const priced = resolveItemLockedPricing(category as any, null);
    return {
      totalFee: Number(priced.totalFee) || 0,
      finderShare: Number(priced.finderShare) || 0,
      agentShare: Number(priced.agentShare) || 0,
      platformShare: Number(priced.platformShare) || 0,
    };
  } catch {
    return null;
  }
}

/** The drawn Customer-fee cell: the fee a new item would lock. */
export function categoryFeeText(category: AdminCategoryRow): string {
  const priced = categoryLockedPricing(category);
  return priced === null ? CATEGORY_EMPTY_VALUE : formatKes(priced.totalFee);
}

// -----------------------------------------------------------------------------
// ROW VOCABULARY
// -----------------------------------------------------------------------------
const normalizeName = (value: unknown): string =>
  String(value ?? '').trim().toLowerCase().replace(/\s+/g, ' ');

/** The proposal states the board shows. `rejected` is a decision, not a queue. */
const VISIBLE_PROPOSAL_STATUSES = ['pending', 'approved'];

export function categoryRowKey(row: CategoryBoardRow): string {
  return row.key;
}

/** The table's Name cell and the panel's title. */
export function categoryRowName(row: CategoryBoardRow): string {
  return row.kind === 'category' ? row.category.name_en || 'Name not recorded' : row.proposal.proposed_name || 'Name not recorded';
}

/** The table's ID cell: a proposal has no id until an administrator creates it. */
export function categoryRowIdText(row: CategoryBoardRow): string {
  return row.kind === 'category' ? row.category.id : CATEGORY_EMPTY_VALUE;
}

/** The table's Items cell. A proposal holds no items; it holds suggestions. */
export function categoryRowItemCount(row: CategoryBoardRow): number | null {
  if (row.kind === 'proposal') return null;
  const count = Number(row.category.item_count);
  return Number.isFinite(count) ? count : null;
}

export function categoryRowItemsText(row: CategoryBoardRow): string {
  const count = categoryRowItemCount(row);
  return count === null ? CATEGORY_EMPTY_VALUE : String(count);
}

export function categorySensitiveLabel(value: boolean | null | undefined): string {
  if (value === true) return 'Yes';
  if (value === false) return 'No';
  return 'Not recorded';
}

export function categoryRowSensitiveLabel(row: CategoryBoardRow): string {
  return row.kind === 'category' ? categorySensitiveLabel(row.category.is_sensitive_document) : CATEGORY_EMPTY_VALUE;
}

export function categoryRowFeeText(row: CategoryBoardRow): string {
  return row.kind === 'category' ? categoryFeeText(row.category) : CATEGORY_EMPTY_VALUE;
}

/** `Active` / `Inactive` / `Pending proposal` / `Approved proposal`. */
export function categoryRowStateLabel(row: CategoryBoardRow): string {
  if (row.kind === 'proposal') {
    return row.proposal.status === 'approved' ? 'Approved proposal' : 'Pending proposal';
  }
  return row.category.is_active === false ? 'Inactive' : 'Active';
}

export type CategoryStateTone = 'active' | 'inactive' | 'proposal';

export function categoryRowStateTone(row: CategoryBoardRow): CategoryStateTone {
  if (row.kind === 'proposal') return 'proposal';
  return row.category.is_active === false ? 'inactive' : 'active';
}

/** Everything the card's search field looks at. Never a fee: it is a text field. */
export function categoryRowSearchText(row: CategoryBoardRow): string {
  if (row.kind === 'proposal') {
    const proposal = row.proposal;
    return [
      proposal.proposed_name,
      proposal.description,
      proposal.source_role,
      proposal.source_item_id,
      proposal.status,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
  }
  const category = row.category;
  return [category.name_en, category.id].filter(Boolean).join(' ').toLowerCase();
}

// -----------------------------------------------------------------------------
// THE ROW LIST
// -----------------------------------------------------------------------------
/**
 * The drawn row list: every category in the server's canonical order, then the
 * proposals that still need an administrator (`pending`, `approved`).
 *
 * `rejected` proposals are excluded because a rejection is a finished decision,
 * not a queue - the old card made the same choice, and nothing here re-opens it.
 * `suggestionCount` counts every proposal for the SAME proposed name (any status),
 * so a name three people asked for says three - the one figure a proposal row can
 * honestly carry.
 */
export function categoryBoardRows(
  categories: readonly AdminCategoryRow[],
  proposals: readonly CategoryProposalRow[],
): CategoryBoardRow[] {
  const rows: CategoryBoardRow[] = categories.map((category) => ({
    kind: 'category' as const,
    key: `category:${category.id}`,
    category,
  }));

  const suggestionCounts = new Map<string, number>();
  for (const proposal of proposals) {
    const name = normalizeName(proposal.proposed_name);
    suggestionCounts.set(name, (suggestionCounts.get(name) ?? 0) + 1);
  }

  for (const proposal of proposals) {
    const status = String(proposal.status ?? 'pending');
    if (!VISIBLE_PROPOSAL_STATUSES.includes(status)) continue;
    rows.push({
      kind: 'proposal',
      key: `proposal:${proposal.id}`,
      proposal,
      suggestionCount: suggestionCounts.get(normalizeName(proposal.proposed_name)) ?? 1,
    });
  }

  return rows;
}

// -----------------------------------------------------------------------------
// THE CARD'S FILTERS
// -----------------------------------------------------------------------------
export interface CategoryCardFilters {
  search: string;
  chip: CategoryChipKey;
}

export const CATEGORY_EMPTY_FILTERS: CategoryCardFilters = { search: '', chip: 'all' };

/**
 * The chips and the search, applied to the rows in hand.
 *
 * The chips are not a new request: `Active` / `Inactive` are the SAME `is_active`
 * column the table's pill prints, and `Pending proposal` is the state the panel
 * resolves. Nothing here hides a row from the server's answer - the footer says
 * how many of the returned rows are on screen.
 */
export function filterCategoryRows(
  rows: readonly CategoryBoardRow[],
  filters: CategoryCardFilters,
): CategoryBoardRow[] {
  const search = filters.search.trim().toLowerCase();
  return rows.filter((row) => {
    if (filters.chip === 'active') {
      if (row.kind !== 'category' || row.category.is_active === false) return false;
    }
    if (filters.chip === 'inactive') {
      if (row.kind !== 'category' || row.category.is_active !== false) return false;
    }
    if (filters.chip === 'proposal' && row.kind !== 'proposal') return false;
    if (search !== '' && !categoryRowSearchText(row).includes(search)) return false;
    return true;
  });
}

/** The drawn select's slot. `canonical` is the server's own order and sorts nothing. */
export function sortCategoryRows(
  rows: readonly CategoryBoardRow[],
  sort: CategorySortKey,
): CategoryBoardRow[] {
  if (sort === 'canonical') return rows.slice();
  const feeOf = (row: CategoryBoardRow): number =>
    row.kind === 'category' ? categoryLockedPricing(row.category)?.totalFee ?? -1 : -1;
  const itemsOf = (row: CategoryBoardRow): number => categoryRowItemCount(row) ?? -1;
  const copy = rows.slice();
  copy.sort((a, b) => {
    if (sort === 'fee-desc') return feeOf(b) - feeOf(a);
    if (sort === 'items-desc') return itemsOf(b) - itemsOf(a);
    return categoryRowName(a).localeCompare(categoryRowName(b));
  });
  return copy;
}

export function categoryHasActiveFilters(
  filters: CategoryCardFilters,
  sort: CategorySortKey = 'canonical',
): boolean {
  return filters.search.trim() !== '' || filters.chip !== 'all' || sort !== 'canonical';
}

// -----------------------------------------------------------------------------
// THE KPI STRIP
// -----------------------------------------------------------------------------
const mostCommon = (values: readonly number[]): { value: number; count: number } | null => {
  if (values.length === 0) return null;
  const counts = new Map<number, number>();
  for (const value of values) {
    const key = Math.round(value * 100) / 100;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  let best: { value: number; count: number } | null = null;
  for (const [value, count] of counts) {
    if (best === null || count > best.count) best = { value, count };
  }
  return best;
};

/**
 * The drawn four tiles, counted from the rows this read RETURNED.
 *
 * Two of the drawing's labels could not be reproduced literally, and both are
 * stated as what they actually are:
 *   * the fourth tile is drawn `DEFAULT CUSTOMER FEE KES 300`, but no category is
 *     the default - a new item is priced by the category it is reported in - so the
 *     tile reports the MOST COMMON locked customer fee across the loaded rows and
 *     says how many rows it was counted from;
 *   * `CATEGORIES` / `SENSITIVE DOCUMENTS` / `PENDING PROPOSALS` are counts of the
 *     loaded rows, not database totals: the endpoint returns the whole taxonomy
 *     with no total, so the hint says "in this read".
 */
export function categoryTiles(
  categories: readonly AdminCategoryRow[],
  proposals: readonly CategoryProposalRow[],
): AdminKpiItem[] {
  const sensitive = categories.filter((category) => category.is_sensitive_document === true).length;
  const pendingProposals = proposals.filter(
    (proposal) => String(proposal.status ?? 'pending') === 'pending',
  ).length;
  const priced = categories
    .map((category) => categoryLockedPricing(category)?.totalFee)
    .filter((fee): fee is number => typeof fee === 'number');
  const common = mostCommon(priced);

  return [
    {
      key: 'categories',
      label: 'Categories',
      value: String(categories.length),
      hint: 'in this read',
    },
    {
      key: 'sensitive',
      label: 'Sensitive documents',
      value: String(sensitive),
      hint: `of the ${categories.length} loaded`,
    },
    {
      key: 'proposals',
      label: 'Pending proposals',
      value: String(pendingProposals),
      hint: pendingProposals === 0 ? 'none waiting on a decision' : 'waiting on a decision',
      tone: pendingProposals > 0 ? 'attention' : 'neutral',
    },
    {
      key: 'fee',
      label: 'Most common customer fee',
      value: common === null ? CATEGORY_EMPTY_VALUE : formatKes(common.value),
      hint:
        common === null
          ? 'no priced category in this read'
          : `${common.count} of ${priced.length} priced categories`,
    },
  ];
}

// -----------------------------------------------------------------------------
// PAGING (a local window over the rows this read returned)
// -----------------------------------------------------------------------------
export interface CategoryPage {
  rows: CategoryBoardRow[];
  page: number;
  pageCount: number;
  pageSize: number;
  total: number;
  start: number;
  end: number;
}

/**
 * `GET /api/admin/categories` has no pagination and no `total`, so paging here is
 * a window over rows already in hand. `categoryRowWindowText` says exactly that;
 * the panel never claims a database page.
 */
export function paginateCategoryRows(
  rows: readonly CategoryBoardRow[],
  page: number,
  pageSize: number,
): CategoryPage {
  const size = Math.max(1, Math.floor(pageSize));
  const total = rows.length;
  const pageCount = Math.max(1, Math.ceil(total / size));
  const current = Math.min(Math.max(1, Math.floor(page)), pageCount);
  const offset = (current - 1) * size;
  const slice = rows.slice(offset, offset + size);
  return {
    rows: slice,
    page: current,
    pageCount,
    pageSize: size,
    total,
    start: total === 0 ? 0 : offset + 1,
    end: offset + slice.length,
  };
}

/** The drawn footer strip's sentence ("4 of 4 shown"), stated precisely. */
export function categoryRowWindowText(page: CategoryPage): string {
  if (page.total === 0) return 'No rows to show';
  return `${page.start}\u2013${page.end} of ${page.total} rows this read returned`;
}

// -----------------------------------------------------------------------------
// SELECTION (tri-valued, so "nobody chose yet" is not "the operator closed it")
// -----------------------------------------------------------------------------
export interface CategorySelection {
  id: string | null;
  row: CategoryBoardRow | null;
}

/**
 *   `undefined` - nobody has chosen: the FIRST row of the page is open, which is
 *                 the drawn board's state (its panel is filled on first paint).
 *   `null`      - the operator closed the panel: nothing is open (dashed panel).
 *   an id       - that row. If paging or a filter moved it away, the first row of
 *                 the new page opens instead of leaving the panel silently empty
 *                 for a row that is no longer on screen.
 */
export function selectCategoryRow(
  rows: readonly CategoryBoardRow[],
  chosen: string | null | undefined,
): CategorySelection {
  if (rows.length === 0) return { id: null, row: null };
  if (chosen === null) return { id: null, row: null };
  const found = chosen === undefined ? rows[0] : rows.find((row) => row.key === chosen) ?? rows[0];
  return { id: found.key, row: found };
}

// -----------------------------------------------------------------------------
// THE PANEL'S STATEMENTS
// -----------------------------------------------------------------------------
/**
 * The drawn `Cannot delete: 212 items are categorised under it.` banner, derived
 * from the SAME `item_count` the delete guard consults. `DEL-`'s rule is the
 * server's: a category referenced by an item cannot be deleted.
 */
export function categoryDeleteBlockedNote(category: AdminCategoryRow): string | null {
  const count = Number(category.item_count);
  if (!Number.isFinite(count) || count <= 0) return null;
  return `Cannot delete: ${count} item${count === 1 ? ' is' : 's are'} categorised under it.`;
}

/**
 * A canonical (seed-derived) category can be deactivated but never deleted - the
 * server refuses the DELETE with a 409 - so its panel says so instead of printing
 * a red control that cannot work.
 */
export function categoryCanonicalNote(category: AdminCategoryRow): string | null {
  if (category.is_canonical !== true) return null;
  return 'Canonical category: deactivate only \u2014 it can never be deleted.';
}

/** Short, panel-width labels for the canonical masking styles. */
export const CATEGORY_CLUE_STYLE_LABELS: Record<string, string> = {
  none: 'None \u2014 no clue published',
  national_id: 'National ID \u2014 first 2 characters',
  passport: 'Passport \u2014 first character',
  driving_licence: 'Driving licence \u2014 first character',
  card: 'Card \u2014 last 4 digits',
  generic: 'Generic \u2014 first character',
};

export function categoryClueStyleLabel(value: string | null | undefined): string {
  if (value === null || value === undefined || value === '') return CATEGORY_EMPTY_VALUE;
  return CATEGORY_CLUE_STYLE_LABELS[value] ?? value;
}

/** `Assigned Agent` / `Finder`, the vocabulary the old proposals card used. */
export function categoryProposalSourceLabel(proposal: CategoryProposalRow): string {
  return proposal.source_role === 'agent' ? 'Assigned Agent' : 'Finder';
}

/** The proposal's submitted time, or the console's words when none was stored. */
export function categoryProposalSubmittedAt(proposal: CategoryProposalRow): string {
  if (!proposal.submitted_at) return 'Not recorded';
  const parsed = new Date(proposal.submitted_at);
  return Number.isNaN(parsed.getTime()) ? 'Not recorded' : parsed.toLocaleString();
}

/**
 * An approved proposal may already have been turned into a category (or its name
 * may now exist for any other reason). The old card checked this before offering
 * `Create category and set pricing`, and so does the panel.
 */
export function categoryProposalInTaxonomy(
  proposal: CategoryProposalRow,
  categories: readonly AdminCategoryRow[],
): boolean {
  const name = normalizeName(proposal.proposed_name);
  if (name === '') return false;
  return categories.some((category) => normalizeName(category.name_en) === name);
}
