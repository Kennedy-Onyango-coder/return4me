// STEP 9 (GROUP H - item 8, Found Items) - THE DRAWN BOARD'S READ MODEL (PURE).
// =============================================================================
// The drawing
// (design/return4me-design-handoff/reference/jsx/AdminOps--found-items.tsx)
// paints a four-tile KPI strip, a filter card (search, five chips, the Category /
// Review status / Record view / Period selects and `Export CSV`), ONE card
// holding a six-column table - Reference / Item / Category / Agent station /
// Reported / Status - with a footer strip, and a 300px `<aside>` describing the
// selected item. The live console rendered a STACK of full-detail cards instead:
// no table, no panel, no row selection and no pager, with the archive state
// carried by four pressable metric tiles above the filter panel.
//
// WHAT THIS MODULE IS ALLOWED TO DECIDE
//   Only labels. It never requests, sorts a request, filters server-side, mutates
//   or acts: the rows are the ones the bulk dashboard snapshot already returned,
//   and the panel beside the table reads the same row the table printed. Every
//   rule it exists to keep honest is about words, because the danger on this
//   board is a cell that INVENTS a fact:
//
//   1. MISSING IS NOT EMPTY, AND A GUESS IS NOT THE CATEGORY. A category nobody
//      has verified prints the sentence the console already used for that state
//      ("Awaiting agent verification") - never a blank cell, and never the
//      finder-selected or photo-suggested guess presented as the category. Those
//      two are still named in the full record, where they are labelled unverified.
//
//   2. A ROW WITH NO HUB IS NOT A ROW AT A HUB. `assigned_agent_id` pointing at a
//      hub the payload no longer lists prints the words the full record already
//      used ("No Assigned Agent (Error)") rather than an empty Agent station cell.
//
//   3. AN ARCHIVED ROW DOES NOT COUNT AS WORK IN PROGRESS. The four KPI tiles
//      count only rows that are neither archived nor withdrawn - the drawn
//      "ITEMS IN OPERATIONS" - so the strip can never claim more live work than the
//      workspace actually shows.
//
//   4. THE GUARDS ARE THE CALLER'S, MIRRORED, NOT WIDENED.
//      `foundItemActionGuards` restates the enablement rules the full record's own
//      controls already apply (see AdminView: archive is refused once a hub holds
//      the item, withdraw is refused for claimed / stolen / legal-hold rows). This
//      module can only ever return `false` where the full record returns `false`:
//      when in doubt the panel's control is DISABLED, and the server re-checks
//      every transition anyway.
import type { AdminKpiItem } from '../shared/AdminKpiStrip';

/** Loaded rows per page - the size the console's other row boards use. */
export const FOUND_ITEMS_PAGE_SIZE = 25;

/** The visible marker for a value the dashboard read did not carry. */
export const FOUND_ITEM_NOT_RECORDED_TEXT = 'Not recorded';

/** The drawn table's marker for "no figure applies here". */
export const FOUND_ITEM_EMPTY_CELL_TEXT = '\u2014';

/** The words the full record already prints for a row with no reachable hub. */
export const FOUND_ITEM_NO_AGENT_TEXT = 'No Assigned Agent (Error)';

/** The words the full record already prints for an unverified category. */
export const FOUND_ITEM_UNVERIFIED_CATEGORY_TEXT = 'Awaiting agent verification';


/** No item name was recorded by the finder. */
export const FOUND_ITEM_NAME_UNRECORDED_TEXT = 'Item name not recorded';

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
}

/** A trimmed, non-empty string, or null. Numbers are never coerced to text. */
function optionalText(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

/** The row's reference, or the explicit missing marker. Never blank. */
export function foundItemReference(row: unknown): string {
  return optionalText(asRecord(row).id) ?? 'Reference not recorded';
}

/**
 * The Item cell. The finder's own name for the item is what the drawing prints;
 * the finder-reported DOCUMENT TYPE is the same fact for a document, and a row
 * that recorded neither says so instead of borrowing an unrelated field (the
 * verified NAME belongs to a person, not to an item, and printing it here would
 * label a national ID with its owner's name).
 */
export function foundItemName(row: unknown): string {
  const record = asRecord(row);
  return (
    optionalText(record.item_name) ??
    optionalText(record.reported_document_type) ??
    FOUND_ITEM_NAME_UNRECORDED_TEXT
  );
}

/**
 * Which category id the row is actually filed under, in the console's existing
 * precedence: a verified category wins, then the finder's choice, then the photo
 * suggestion, then whatever category id the row carries.
 */
export function foundItemCategoryId(row: unknown): string | null {
  const record = asRecord(row);
  return (
    optionalText(record.verified_category_id) ??
    optionalText(record.finder_selected_category_id) ??
    optionalText(record.suggested_category_id) ??
    optionalText(record.category_id)
  );
}

/** True when the row's category has been verified by a hub or an administrator. */
export function foundItemCategoryVerified(row: unknown): boolean {
  return optionalText(asRecord(row).verified_category_id) !== null;
}

/**
 * The Category cell.
 *
 * `nameById` is the categories list the console already loaded (id -> English
 * name). A verified category prints its name; an UNVERIFIED one prints the
 * console's existing words for that state, because the id it holds is a guess and
 * a guess printed as the category is a claim nobody made. When the name behind a
 * verified id is not in the loaded list, the id is printed as-is (it is a real
 * key an administrator can act on) rather than "Not recorded".
 */
export function foundItemCategoryLabel(
  row: unknown,
  nameById: Record<string, string> = {},
): string {
  const record = asRecord(row);
  const verifiedId = optionalText(record.verified_category_id);
  if (verifiedId === null) return FOUND_ITEM_UNVERIFIED_CATEGORY_TEXT;
  const name = optionalText(nameById[verifiedId]) ?? optionalText(record.category_name_en);
  return name ?? verifiedId;
}

/**
 * The Agent station cell. The hub is resolved from the agents list the same
 * dashboard read returned, by id - never by name matching, and never by position.
 * A row whose hub is not in that list says so (rule 2 above).
 */
export function foundItemAgentStation(
  row: unknown,
  nameById: Record<string, string> = {},
): string {
  const assignedId = optionalText(asRecord(row).assigned_agent_id);
  if (assignedId === null) return FOUND_ITEM_NO_AGENT_TEXT;
  return optionalText(nameById[assignedId]) ?? FOUND_ITEM_NO_AGENT_TEXT;
}

/**
 * The Reported cell: a short local date, the way the drawing prints it ("5 Dec").
 * A timestamp that is not a date says so instead of "Invalid Date".
 */
export function foundItemReportedDate(row: unknown): string {
  const value = asRecord(row).created_at;
  if (typeof value !== 'string' || !value.trim()) return FOUND_ITEM_NOT_RECORDED_TEXT;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return FOUND_ITEM_NOT_RECORDED_TEXT;
  return date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

// -----------------------------------------------------------------------------
// STATUS (+ the review flag the drawing prints as a pill of its own)
// -----------------------------------------------------------------------------
/**
 * The Status cell in the drawing's words.
 *
 * An unrecognised token is printed as words (`replaceAll('_', ' ')`) rather than
 * mapped onto the nearest known state: a status this console cannot read must
 * never be shown as `At agent station`, which is the state that lets an item be
 * claimed.
 */
export function foundItemStatusLabel(row: unknown): string {
  const status = optionalText(asRecord(row).status);
  if (status === null) return 'Status not recorded';
  if (status === 'awaiting_dropoff') return 'Awaiting drop-off';
  if (status === 'at_agent') return 'At agent station';
  if (status === 'claimed') return 'Claimed';
  if (status === 'expired') return 'Expired';
  if (status === 'suspected_stolen') return 'Suspected stolen';
  if (status === 'legal_hold') return 'Legal hold';
  return status.replaceAll('_', ' ');
}

/**
 * The badge tone for a status. Unreadable is neutral, never green: `success` is
 * the tone of a row a claimant can actually recover, and only `at_agent` and
 * `claimed` earn it.
 */
export function foundItemStatusVariant(
  row: unknown,
): 'success' | 'warning' | 'danger' | 'neutral' {
  const status = optionalText(asRecord(row).status);
  if (status === 'at_agent' || status === 'claimed') return 'success';
  if (status === 'awaiting_dropoff') return 'warning';
  if (status === 'suspected_stolen' || status === 'legal_hold') return 'danger';
  return 'neutral';
}

/** True when an administrator (or the auto-flag rule) flagged the row for review. */
export function foundItemFlagged(row: unknown): boolean {
  return asRecord(row).flaggedForReview === true;
}

/** True when the row is neither archived nor withdrawn - i.e. in operations. */
export function foundItemInOperations(row: unknown): boolean {
  const record = asRecord(row);
  return !record.archived_at && !record.withdrawn_at;
}

/**
 * The panel's note.
 *
 * The drawing prints one sentence, for a national ID: "Sensitive document. Admins
 * see the full photo. Others never do." The DTO defaults `is_sensitive_document`
 * to TRUE (src/services/adminSafeViews.ts: it is only false when the row says so),
 * so the drawn sentence is what the server's own default asks this console to say.
 * For a row the server does NOT consider sensitive, the panel states what is true
 * of every item instead - it never promises a photo nobody may see.
 */
export function foundItemNote(row: unknown): string {
  const record = asRecord(row);
  return record.is_sensitive_document === false
    ? 'Report and custody history are retained for every state change.'
    : 'Sensitive document. Admins see the full photo. Others never do.';
}

// -----------------------------------------------------------------------------
// ACTION GUARDS - mirrored from the full record, never widened
// -----------------------------------------------------------------------------
export interface FoundItemActionGuards {
  /** Editing is the review flow; it is available for every found report. */
  canEdit: boolean;
  /** Archive is refused once a hub holds the item (its custody is physical). */
  canArchive: boolean;
  canRestore: boolean;
  /** A public listing cannot be withdrawn for a claimed / stolen / held item. */
  canWithdraw: boolean;
  canFlagStolen: boolean;
  canPlaceLegalHold: boolean;
  canClearHold: boolean;
}

/**
 * The enablement rules the full record's own controls already apply, restated once
 * so the drawn panel cannot offer a transition the server would refuse:
 *
 *   * archive  - only an unassigned row still awaiting drop-off (or a rejected
 *                report) can leave the workspace; an item in a hub's custody is
 *                physical and cannot be archived from a screen;
 *   * withdraw - refused for claimed, suspected-stolen and legal-hold rows;
 *   * flag / hold - a row already under one of those two holds offers `Clear hold`
 *                instead of both.
 *
 * Task-in-flight disabling is the CALLER's (`isActionInFlight`) - a guard here is
 * about the row's state, not about a request being in progress.
 */
export function foundItemActionGuards(row: unknown): FoundItemActionGuards {
  const record = asRecord(row);
  const status = optionalText(record.status);
  const archived = Boolean(record.archived_at);
  const held = status === 'suspected_stolen' || status === 'legal_hold';

  return {
    canEdit: true,
    canArchive:
      !archived && !optionalText(record.assigned_agent_id) &&
      (status === 'awaiting_dropoff' || status === 'rejected'),
    canRestore: archived,
    canWithdraw: !archived && !held && status !== 'claimed',
    canFlagStolen: !archived && !held,
    canPlaceLegalHold: !archived && !held,
    canClearHold: held,
  };
}

// -----------------------------------------------------------------------------
// THE DRAWN KPI STRIP
// -----------------------------------------------------------------------------
export interface FoundItemQueueSummary {
  /** Rows the dashboard read returned, before any filter. */
  loaded: number;
  /** Rows neither archived nor withdrawn - the drawn "ITEMS IN OPERATIONS". */
  inOperations: number;
  /** Of those, rows sitting at a hub's station. */
  atAgentStation: number;
  /** Of those, rows flagged for review. */
  flagged: number;
  /** Of those, rows under a legal hold. */
  legalHold: number;
}

/**
 * Counts the rows it is given. Nothing is requested and nothing is inferred: a
 * figure here is always a count of rows the table below can actually show (for the
 * three sub-figures, after the archive/withdrawal rule above).
 */
export function summarizeFoundItems(rows: readonly unknown[]): FoundItemQueueSummary {
  const summary: FoundItemQueueSummary = {
    loaded: rows.length,
    inOperations: 0,
    atAgentStation: 0,
    flagged: 0,
    legalHold: 0,
  };
  for (const row of rows) {
    if (!foundItemInOperations(row)) continue;
    summary.inOperations += 1;
    const status = optionalText(asRecord(row).status);
    if (status === 'at_agent') summary.atAgentStation += 1;
    if (status === 'legal_hold') summary.legalHold += 1;
    if (foundItemFlagged(row)) summary.flagged += 1;
  }
  return summary;
}

/**
 * The four drawn tiles: ITEMS IN OPERATIONS / AT AGENT STATION / FLAGGED / LEGAL
 * HOLD, in the drawing's order. `attention` marks what waits on a person (flagged),
 * `risk` what holds a row back (legal hold); the drawn colours are the same two.
 */
export function foundItemQueueTiles(summary: FoundItemQueueSummary): AdminKpiItem[] {
  return [
    { key: 'in-operations', label: 'Items in operations', value: String(summary.inOperations) },
    { key: 'at-agent-station', label: 'At agent station', value: String(summary.atAgentStation) },
    { key: 'flagged', label: 'Flagged', value: String(summary.flagged), tone: 'attention' },
    { key: 'legal-hold', label: 'Legal hold', value: String(summary.legalHold), tone: 'risk' },
  ];
}

// -----------------------------------------------------------------------------
// THE DRAWN CHIP ROW
// -----------------------------------------------------------------------------
/**
 * The five chips the drawing prints: All / At agent station / Flagged / Legal
 * hold / Claimed.
 *
 * Each one is a state THIS table can show - all five are row values the dashboard
 * payload carries - so no chip can silently empty the table by selecting a queue
 * that is not rendered here. The drawing's "Period" select is the one drawn
 * control with no live counterpart (a loaded row is filtered by the record view
 * and by `created_at`, but the board has no server list to page by date), so it is
 * absent rather than decorative; `Export CSV` is absent because no export
 * endpoint exists.
 */
export type FoundItemQuickFilter = 'all' | 'at-agent' | 'flagged' | 'legal-hold' | 'claimed';

export const FOUND_ITEMS_QUICK_FILTERS: readonly {
  key: FoundItemQuickFilter;
  label: string;
}[] = [
  { key: 'all', label: 'All' },
  { key: 'at-agent', label: 'At agent station' },
  { key: 'flagged', label: 'Flagged' },
  { key: 'legal-hold', label: 'Legal hold' },
  { key: 'claimed', label: 'Claimed' },
];

/**
 * True when a row is in the state a chip selects. Pure and total: an unknown chip
 * value matches everything, exactly as `All` does, so a stale chip can never hide
 * every row.
 */
export function foundItemMatchesQuick(row: unknown, quick: FoundItemQuickFilter): boolean {
  const status = optionalText(asRecord(row).status);
  switch (quick) {
    case 'at-agent':
      return status === 'at_agent';
    case 'flagged':
      return foundItemFlagged(row);
    case 'legal-hold':
      return status === 'legal_hold';
    case 'claimed':
      return status === 'claimed';
    default:
      return true;
  }
}

// -----------------------------------------------------------------------------
// PAGING - the drawn footer strip ("5 of 5 shown" + Previous / Next)
// -----------------------------------------------------------------------------
export interface FoundItemPage<T> {
  /** The rows on this page. */
  rows: T[];
  /** 1-based page number actually shown, clamped to the available pages. */
  page: number;
  pageCount: number;
  /** 1-based index of the first row on the page (0 when there is none). */
  start: number;
  /** 1-based index of the last row on the page (0 when there is none). */
  end: number;
  total: number;
}

/**
 * Slice the already-filtered rows. Nothing is dropped: every row stays reachable
 * through Previous / Next, which is why the drawn pager is built at all.
 */
export function paginateFoundItems<T>(
  rows: readonly T[],
  page: number,
  pageSize: number = FOUND_ITEMS_PAGE_SIZE,
): FoundItemPage<T> {
  const total = rows.length;
  const size = pageSize > 0 ? pageSize : FOUND_ITEMS_PAGE_SIZE;
  const pageCount = Math.max(1, Math.ceil(total / size));
  const requested = Number.isFinite(page) ? Math.trunc(page) : 1;
  const safePage = Math.min(Math.max(1, requested), pageCount);
  const cursor = (safePage - 1) * size;
  return {
    rows: rows.slice(cursor, cursor + size),
    page: safePage,
    pageCount,
    start: total === 0 ? 0 : cursor + 1,
    end: Math.min(cursor + size, total),
    total,
  };
}

/**
 * The footer's row window. "Loaded" is deliberate: these are the records this
 * dashboard read returned, not every found report that exists - the payload
 * carries no server pagination for items, so no total may be implied beyond what
 * loaded.
 */
export function foundItemsRowWindowText(shown: FoundItemPage<unknown>): string {
  if (shown.total === 0) return 'No loaded items to show';
  return `Showing ${shown.start}\u2013${shown.end} of ${shown.total} loaded items`;
}

/** A stable key: the reference is normally present; the index keeps it unique. */
export function foundItemRowKey(row: unknown, index: number): string {
  return optionalText(asRecord(row).id) ?? `item:${index}`;
}

/** The row control's accessible name - the reference AND the item it selects. */
export function foundItemOpenLabel(row: unknown): string {
  return `Open found item ${foundItemReference(row)}: ${foundItemName(row)}`;
}

/** True when any control on the drawn card would narrow the loaded rows. */
export function foundItemHasActiveFilters(filters: {
  search: string;
  quick: FoundItemQuickFilter;
  status: string;
  flag: string;
  archive: string;
  category: string;
}): boolean {
  return Boolean(
    filters.search.trim() ||
      filters.quick !== 'all' ||
      filters.status !== 'all' ||
      filters.flag !== 'all' ||
      filters.archive !== 'active' ||
      filters.category !== 'all',
  );
}



