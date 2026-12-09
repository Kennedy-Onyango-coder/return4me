// STEP 12 (GROUP H - item 11, Manual Review) - THE DRAWN QUEUE'S READ MODEL (PURE).
// =============================================================================
// The drawing (design/return4me-design-handoff/reference/jsx/AdminOps--manual-review.tsx)
// and its record page (AdminOps--manual-review-detail.tsx) paint:
//
//   * a four-tile KPI strip - FLAGGED ITEMS / WITHOUT A HUB / WITH A HUB /
//     CATEGORY PROPOSALS;
//   * a filter card - search, three chips, a Period select and `Export CSV`;
//   * ONE card holding a six-column table - Reference / Item / Why flagged /
//     Assignment / Distance / Reported - with a footer strip that states the row
//     window and carries Previous / Next;
//   * an `<aside>` panel for the selected row, and a record page with an Item
//     card, an Assignment metadata card, a Correct-the-details card, Photos,
//     Actions and History.
//
// The live console rendered a STACK of full-detail cards instead: no table, no
// panel, no row selection, no pager, no record page, and the queue figure sat in
// three pressable-looking `div`s above the list.
//
// WHAT THIS MODULE IS ALLOWED TO DECIDE
//   Only labels. It never requests, never filters server-side, never mutates and
//   never acts: the rows are the ones the bulk dashboard snapshot already
//   returned, and the panel beside the table reads the same row the table
//   printed. Every rule it exists to keep honest is about WORDS, because the
//   danger on this board is a cell that INVENTS a fact:
//
//   1. MISSING IS NOT EMPTY. A field the dashboard read did not carry prints the
//      console's existing words ("Not recorded", "Item name not recorded") rather
//      than a blank cell, and a distance with no usable value prints the drawing's
//      own dash - never `0 km`, and never the `NaN km` the old card produced: it
//      guarded on `!== null`, which `undefined` passes, then ran
//      `parseFloat(undefined).toFixed(2)`.
//
//   2. A ROW WITH NO HUB IS NOT A ROW AT A HUB, and a hub the payload no longer
//      lists is not silently renamed: the panel says the hub is not in this
//      snapshot instead of printing an empty Assignment line.
//
//   3. THE REASON IS DERIVED, AND THE PANEL SAYS SO. No field stores why a row was
//      flagged (`flagged_reason` / `review_reason` do not exist on the admin DTO).
//      `reviewWhyFlaggedLabel` therefore reads the facts that ARE carried - the
//      backup-hub fallback flag, the finder's reputation block, the absence of a
//      hub, the absence of a verified category - in one fixed precedence, and the
//      panel prints a line stating that the sentence is derived rather than
//      recorded. A synthesised audit string presented as a stored reason would be
//      an invented fact; this is a restatement of fields the operator can see.
//
//   4. THE QUEUE IS FLAGGED, NEITHER ARCHIVED NOR WITHDRAWN. `reviewInQueue`
//      restates the rule this console has always applied to the tab (AdminView:
//      `item.flaggedForReview && !item.archived_at && !item.withdrawn_at`), so a
//      tile can never count work the board below it does not show.
//
//   5. NOTHING HERE OFFERS A CONTROL THE CONSOLE DOES NOT HAVE. The drawing's
//      `Export CSV` has no endpoint; the drawing's "block a poorly rated HUB" is
//      this console's finder reputation block, so the panel names the finder and
//      keeps the console's wording.
import type { AdminKpiItem } from '../shared/AdminKpiStrip';

/** Loaded rows per page - the size this console's other row boards use. */
export const MANUAL_REVIEW_PAGE_SIZE = 25;

/** The visible marker for a value the dashboard read did not carry. */
export const MANUAL_REVIEW_NOT_RECORDED_TEXT = 'Not recorded';

/** The drawn table's marker for "no figure applies here". */
export const MANUAL_REVIEW_EMPTY_CELL_TEXT = '\u2014';

/** No item name (or reported document type) was recorded by the finder. */
export const MANUAL_REVIEW_NAME_UNRECORDED_TEXT = 'Item name not recorded';

/** No free-text description was recorded by the finder. */
export const MANUAL_REVIEW_DESCRIPTION_UNRECORDED_TEXT = 'Description not recorded';

/** No location was recorded by the finder. */
export const MANUAL_REVIEW_LOCATION_UNRECORDED_TEXT = 'Found location not recorded';

/** The row holds no hub at all - the state the "Without a hub" tile counts. */
export const MANUAL_REVIEW_NO_HUB_TEXT = 'No hub assigned';

/** The row names a hub that the agents list in this snapshot does not carry. */
export const MANUAL_REVIEW_HUB_NOT_LISTED_TEXT = 'Assigned hub is not in this snapshot';

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
}

/** A trimmed, non-empty string, or null. Non-strings are never coerced to text. */
function optionalText(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

/** A finite number, or null. Numeric strings are accepted (SQLite may return one). */
function numeric(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'string' && value.trim()) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}
// -----------------------------------------------------------------------------
// THE ROW'S OWN FIELDS
// -----------------------------------------------------------------------------
/** The row's reference, or the explicit missing marker. Never blank. */
export function reviewReference(row: unknown): string {
  return optionalText(asRecord(row).id) ?? 'Reference not recorded';
}

/**
 * The Item cell. The finder's own name for the item is what the drawing prints;
 * the finder-reported DOCUMENT TYPE is the same fact for a document. A row that
 * recorded neither says so instead of borrowing an unrelated field - the verified
 * NAME belongs to a person, not to an item.
 */
export function reviewItemName(row: unknown): string {
  const record = asRecord(row);
  return (
    optionalText(record.item_name) ??
    optionalText(record.reported_document_type) ??
    MANUAL_REVIEW_NAME_UNRECORDED_TEXT
  );
}

/** The finder's free-text description, or the marker saying none was recorded. */
export function reviewDescription(row: unknown): string {
  return optionalText(asRecord(row).description) ?? MANUAL_REVIEW_DESCRIPTION_UNRECORDED_TEXT;
}

/**
 * Where the item was found, in the words the row carries: the finder's own
 * description first, then the recorded county. Never assembled from a guess.
 */
export function reviewFoundLocation(row: unknown): string {
  const record = asRecord(row);
  return (
    optionalText(record.location_description) ??
    optionalText(record.found_county) ??
    MANUAL_REVIEW_LOCATION_UNRECORDED_TEXT
  );
}

/** True when an administrator (or the auto-flag rule) flagged the row for review. */
export function reviewFlagged(row: unknown): boolean {
  return asRecord(row).flaggedForReview === true;
}

/**
 * True when the row belongs on THIS board: flagged, and neither archived nor
 * withdrawn (rule 4 in the header). AdminView's queue filter states the same rule.
 */
export function reviewInQueue(row: unknown): boolean {
  const record = asRecord(row);
  return reviewFlagged(row) && !record.archived_at && !record.withdrawn_at;
}

/**
 * True when the matcher had to fall back to the default backup hub, i.e. no
 * eligible hub was in range of the item. This is the fact the drawing prints as
 * "No hub in range".
 */
export function reviewNeedsReassignment(row: unknown): boolean {
  return asRecord(row).needs_manual_agent_reassignment === true;
}

/** The hub id the row holds, or null. */
export function reviewAssignedHubId(row: unknown): string | null {
  return optionalText(asRecord(row).assigned_agent_id);
}

/**
 * The hub the row holds, resolved from the agents list the SAME dashboard read
 * returned, by id - never by name matching, and never by position. A row whose
 * hub is not in that list says so (rule 2 in the header).
 */
export function reviewAssignedHub(
  row: unknown,
  nameById: Record<string, string> = {},
): string {
  const hubId = reviewAssignedHubId(row);
  if (hubId === null) return MANUAL_REVIEW_NO_HUB_TEXT;
  return optionalText(nameById[hubId]) ?? MANUAL_REVIEW_HUB_NOT_LISTED_TEXT;
}

/**
 * The stored assignment distance in kilometres, or null when the row carries no
 * usable number. A string that is not a number ("n/a", "") is null - not 0.
 */
export function reviewDistanceKm(row: unknown): number | null {
  return numeric(asRecord(row).agent_assignment_distance_km);
}

/** One decimal, the way the drawing prints it ("1.2 km"). */
export function reviewDistanceLabel(row: unknown): string {
  const km = reviewDistanceKm(row);
  return km === null ? MANUAL_REVIEW_EMPTY_CELL_TEXT : `${km.toFixed(1)} km`;
}

/**
 * The Reported cell: a short local date, the way the drawing prints it
 * ("6 Dec"). A timestamp that is not a date says so instead of "Invalid Date".
 */
export function reviewReportedDate(row: unknown): string {
  const at = reviewReportedAt(row);
  return at === null
    ? MANUAL_REVIEW_NOT_RECORDED_TEXT
    : new Date(at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

/** The row's `created_at` as epoch milliseconds, or null when it is not a date. */
export function reviewReportedAt(row: unknown): number | null {
  const value = asRecord(row).created_at;
  if (typeof value !== 'string' || !value.trim()) return null;
  const at = new Date(value).getTime();
  return Number.isNaN(at) ? null : at;
}

/** How the row was routed, or the explicit missing marker. */
export function reviewAssignmentMethod(row: unknown): string {
  return optionalText(asRecord(row).agent_assignment_method) ?? MANUAL_REVIEW_NOT_RECORDED_TEXT;
}

/**
 * The routing-evidence confidence tier the server derives from the assignment
 * method and exposes only on the admin DTO (GEO-E1). It never implies verified
 * geography, so it is printed as the raw tier the server sent.
 */
export function reviewEvidenceConfidence(row: unknown): string {
  return optionalText(asRecord(row).agent_assignment_confidence) ?? MANUAL_REVIEW_NOT_RECORDED_TEXT;
}
// -----------------------------------------------------------------------------
// THE ASSIGNMENT PILL (the drawing prints one per row)
// -----------------------------------------------------------------------------
export type ManualReviewAssignmentKey = 'needs-reassignment' | 'assigned' | 'unassigned';

/**
 * Which of the drawing's three assignment states the row is in. The
 * manual-reassignment flag wins over a present hub id on purpose: the row DOES
 * hold the backup hub, and "Assigned to a hub" would hide the work an
 * administrator still has to do.
 */
export function reviewAssignmentKey(row: unknown): ManualReviewAssignmentKey {
  if (reviewNeedsReassignment(row)) return 'needs-reassignment';
  return reviewAssignedHubId(row) === null ? 'unassigned' : 'assigned';
}

/** The pill's words - the drawing's own, for the states it paints. */
export function reviewAssignmentLabel(row: unknown): string {
  switch (reviewAssignmentKey(row)) {
    case 'needs-reassignment':
      return 'Needs manual reassignment';
    case 'assigned':
      return 'Assigned to a hub';
    default:
      return MANUAL_REVIEW_NO_HUB_TEXT;
  }
}

/**
 * The pill's tone. `danger` is the drawn red for a fallback assignment, `warning`
 * the drawn amber for a row that does sit at a hub, `neutral` for one that does
 * not - never `success`: a row on this board is work, not a resolved state.
 */
export function reviewAssignmentVariant(row: unknown): 'danger' | 'warning' | 'neutral' {
  switch (reviewAssignmentKey(row)) {
    case 'needs-reassignment':
      return 'danger';
    case 'assigned':
      return 'warning';
    default:
      return 'neutral';
  }
}
// -----------------------------------------------------------------------------
// WHY FLAGGED - DERIVED, IN A FIXED PRECEDENCE (rule 3 in the header)
// -----------------------------------------------------------------------------
/** The finder's standing block and the counts behind it, or null when absent. */
export interface ManualReviewFinderReputation {
  rejected: number | null;
  total: number | null;
  autoFlag: boolean;
}

/** The reputation block the dashboard row carries, or null when it carries none. */
export function reviewFinderReputation(row: unknown): ManualReviewFinderReputation | null {
  const reputation = asRecord(asRecord(row).reputation);
  if (Object.keys(reputation).length === 0) return null;
  return {
    rejected: numeric(reputation.rejected_reports),
    total: numeric(reputation.total_reports),
    autoFlag: reputation.autoFlag === true,
  };
}

/** True when the auto-flag rule blocked this finder's reports. */
export function reviewHasReputationBlock(row: unknown): boolean {
  return reviewFinderReputation(row)?.autoFlag === true;
}

/** The finder's number, or null. This is what a reputation block is cleared on. */
export function reviewFinderPhone(row: unknown): string | null {
  return optionalText(asRecord(row).finder_phone);
}

/** The reputation line, or the words saying this snapshot carries none. */
export function reviewFinderReputationText(row: unknown): string {
  const reputation = reviewFinderReputation(row);
  if (reputation === null) return 'No finder reputation record in this snapshot';
  if (reputation.total === null) return 'Reputation recorded without a report count';
  return `${reputation.rejected ?? 0} rejected of ${reputation.total} reports`;
}
/**
 * Why this row was flagged, in words an operator can act on.
 *
 * THE PRECEDENCE IS THE POINT. Each branch is a field the dashboard row carries,
 * and the first true one is the strongest reason an administrator has to do
 * something about this row:
 *
 *   1. `needs_manual_agent_reassignment` - the matcher fell back to the default
 *      backup hub, which is the drawing's "No hub in range".
 *   2. the finder's reputation block - the console can lift it from the panel
 *      (the drawing's "Hub has poor reputation"; this console blocks finders).
 *   3. no `assigned_agent_id` - nothing holds the item, so it needs a hub.
 *   4. no `verified_category_id` - the category is still the finder's guess.
 *   5. otherwise the flag itself is the only fact available, and the label says
 *      no more than that.
 */
export function reviewWhyFlaggedLabel(row: unknown): string {
  if (reviewNeedsReassignment(row)) return 'No hub in range';
  if (reviewHasReputationBlock(row)) return 'Finder has poor reputation';
  if (reviewAssignedHubId(row) === null) return 'No hub assigned';
  if (optionalText(asRecord(row).verified_category_id) === null) return 'Category not verified';
  return 'Flagged for review';
}

/**
 * The record page's banner: what this row needs next, phrased from the same three
 * states the assignment pill uses. The drawn sentence ("Pick a hub and give a
 * reason that is stored with the assignment record") is kept where it applies,
 * because the reason field on that page demands exactly that.
 */
export function reviewBannerText(row: unknown): string {
  switch (reviewAssignmentKey(row)) {
    case 'needs-reassignment':
      return 'Needs manual reassignment. Pick a hub and give a reason that is stored with the assignment record.';
    case 'unassigned':
      return 'No hub assigned. Pick a hub and give a reason that is stored with the assignment record.';
    default:
      return 'Assigned to a hub. Correct the details or reassign the hub; every assignment change is stored with its reason.';
  }
}

/**
 * The panel's note - the drawing's own sentence ("Waiting for an administrator.")
 * wherever it is the whole truth, and the fact behind the flag where the operator
 * has a specific job to do.
 */
export function reviewNote(row: unknown): string {
  if (reviewNeedsReassignment(row)) {
    return 'Waiting for an administrator. The backup hub holds this item because no eligible hub was in range.';
  }
  if (reviewAssignedHubId(row) === null) {
    return 'Waiting for an administrator. No hub holds this item yet.';
  }
  return 'Waiting for an administrator.';
}

/**
 * The line that must sit beside the derived reason (rule 3 in the header): the
 * sentence in the Why-flagged cell restates the row's own fields, so it must
 * never read as a stored reason text. Keeping it next to the label is the
 * difference between a summary and a fabricated audit trail.
 */
export const MANUAL_REVIEW_REASON_DERIVED_NOTE =
  'Why flagged is derived from this row\u2019s assignment and reputation fields; no reason text is stored for the flag.';
// -----------------------------------------------------------------------------
// THE DRAWN CHIP ROW
// -----------------------------------------------------------------------------
/**
 * The three chips the drawing prints: All / Needs manual reassignment / Assigned
 * to a hub. Each is a state a row on THIS board can be in, so no chip can empty
 * the table by selecting a queue that is not rendered here. The drawing's
 * `Export CSV` is absent because no export endpoint exists; its slot carries
 * `Clear filters`, the one control this card actually has.
 */
export type ManualReviewQuickFilter = 'all' | 'needs-reassignment' | 'assigned';

export const MANUAL_REVIEW_QUICK_FILTERS: readonly {
  key: ManualReviewQuickFilter;
  label: string;
}[] = [
  { key: 'all', label: 'All' },
  { key: 'needs-reassignment', label: 'Needs manual reassignment' },
  { key: 'assigned', label: 'Assigned to a hub' },
];

/**
 * True when a row is in the state a chip selects. Pure and total: an unrecognised
 * chip value matches everything, exactly as `All` does, so a stale chip can never
 * hide every row.
 */
export function reviewMatchesQuick(row: unknown, quick: ManualReviewQuickFilter): boolean {
  switch (quick) {
    case 'needs-reassignment':
      return reviewAssignmentKey(row) === 'needs-reassignment';
    case 'assigned':
      return reviewAssignmentKey(row) === 'assigned';
    default:
      return true;
  }
}

// -----------------------------------------------------------------------------
// THE DRAWN PERIOD SELECT (over `created_at`, the only date these rows carry)
// -----------------------------------------------------------------------------
export type ManualReviewPeriod = 'all' | '30d' | '7d' | 'today' | 'year';

/** The drawing's four periods, plus the honest "no period" default. */
export const MANUAL_REVIEW_PERIODS: readonly {
  key: ManualReviewPeriod;
  label: string;
}[] = [
  { key: 'all', label: 'All reported dates' },
  { key: '30d', label: 'Last 30 days' },
  { key: '7d', label: 'Last 7 days' },
  { key: 'today', label: 'Today' },
  { key: 'year', label: 'This year' },
];

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * True when the row's `created_at` falls inside the selected period.
 *
 * A row whose timestamp this snapshot does not carry matches NO bounded period:
 * it cannot be shown to be inside a window, and including it would make "Today"
 * mean "today, or whenever". `now` is injected so the rule is testable and never
 * depends on the machine's clock at render time.
 */
export function reviewMatchesPeriod(
  row: unknown,
  period: ManualReviewPeriod,
  now: number = Date.now(),
): boolean {
  if (period === 'all') return true;
  const at = reviewReportedAt(row);
  if (at === null) return false;
  switch (period) {
    case '7d':
      return at >= now - 7 * DAY_MS;
    case '30d':
      return at >= now - 30 * DAY_MS;
    case 'today': {
      const start = new Date(now);
      start.setHours(0, 0, 0, 0);
      return at >= start.getTime() && at <= now;
    }
    case 'year': {
      const start = new Date(now);
      start.setMonth(0, 1);
      start.setHours(0, 0, 0, 0);
      return at >= start.getTime();
    }
    default:
      return true;
  }
}

/**
 * The drawn search field, over the fields this board prints AND the ones the
 * panel states - an operator who can see a number in the panel can search it.
 * Case-insensitive; an empty query matches everything.
 */
export function reviewMatchesSearch(row: unknown, search: string): boolean {
  const query = search.toLowerCase().trim();
  if (!query) return true;
  const record = asRecord(row);
  const haystack = [
    optionalText(record.id),
    optionalText(record.item_name),
    optionalText(record.reported_document_type),
    optionalText(record.description),
    optionalText(record.location_description),
    optionalText(record.found_county),
    optionalText(record.finder_phone),
  ];
  return haystack.some((value) => value !== null && value.toLowerCase().includes(query));
}
// -----------------------------------------------------------------------------
// THE CARD'S FILTERS, AS ONE PURE FUNCTION
// -----------------------------------------------------------------------------
export interface ManualReviewFilters {
  search: string;
  quick: ManualReviewQuickFilter;
  period: ManualReviewPeriod;
}

/** The rows this card's three controls select, in the caller's order. */
export function filterReviewRows<T>(
  rows: readonly T[],
  filters: ManualReviewFilters,
  now: number = Date.now(),
): T[] {
  return rows.filter(
    (row) =>
      reviewMatchesSearch(row, filters.search) &&
      reviewMatchesQuick(row, filters.quick) &&
      reviewMatchesPeriod(row, filters.period, now),
  );
}

/** True when any control on the drawn card would narrow the loaded rows. */
export function reviewHasActiveFilters(filters: ManualReviewFilters): boolean {
  return filters.search.trim() !== '' || filters.quick !== 'all' || filters.period !== 'all';
}

// -----------------------------------------------------------------------------
// THE DRAWN KPI STRIP
// -----------------------------------------------------------------------------
export interface ManualReviewQueueSummary {
  /** Rows the dashboard read returned, before any filter. */
  loaded: number;
  /** Rows on this board: flagged, neither archived nor withdrawn. */
  inQueue: number;
  /** Of those, rows holding no hub at all. */
  withoutHub: number;
  /** Of those, rows holding a hub id (including the backup hub). */
  withHub: number;
  /** Of those, rows the matcher had to hand to the default backup hub. */
  needsReassignment: number;
  /** Category proposals still awaiting a decision (the drawn fourth tile). */
  pendingCategoryProposals: number;
}

/**
 * Counts the rows it is given. Nothing is requested and nothing is inferred: a
 * figure here is always a count of rows the board below can actually show.
 *
 * `proposals` is the category-proposal list the Categories tab already loads; the
 * drawn fourth tile counts the pending ones. It is the one tile that is not about
 * a queue row, which is why that tile's hint says where those records are decided.
 */
export function summarizeReviewQueue(
  rows: readonly unknown[],
  proposals: readonly unknown[] = [],
): ManualReviewQueueSummary {
  const summary: ManualReviewQueueSummary = {
    loaded: rows.length,
    inQueue: 0,
    withoutHub: 0,
    withHub: 0,
    needsReassignment: 0,
    pendingCategoryProposals: 0,
  };
  for (const row of rows) {
    if (!reviewInQueue(row)) continue;
    summary.inQueue += 1;
    if (reviewAssignedHubId(row) === null) summary.withoutHub += 1;
    else summary.withHub += 1;
    if (reviewNeedsReassignment(row)) summary.needsReassignment += 1;
  }
  for (const proposal of proposals) {
    if (optionalText(asRecord(proposal).status) === 'pending') {
      summary.pendingCategoryProposals += 1;
    }
  }
  return summary;
}

/**
 * The four drawn tiles, in the drawing's order. `attention` marks the queue
 * itself and `risk` the rows nothing holds; the fourth tile is not a row count at
 * all, so its hint says where those records are decided.
 */
export function reviewQueueTiles(summary: ManualReviewQueueSummary): AdminKpiItem[] {
  return [
    { key: 'flagged', label: 'Flagged items', value: String(summary.inQueue), tone: 'attention' },
    { key: 'without-hub', label: 'Without a hub', value: String(summary.withoutHub), tone: 'risk' },
    { key: 'with-hub', label: 'With a hub', value: String(summary.withHub) },
    {
      key: 'category-proposals',
      label: 'Category proposals',
      value: String(summary.pendingCategoryProposals),
      hint: 'Pending, decided on the Categories tab',
    },
  ];
}
// -----------------------------------------------------------------------------
// PAGING - the drawn footer strip ("2 of 2 shown" + Previous / Next)
// -----------------------------------------------------------------------------
export interface ManualReviewPage<T> {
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
 * through Previous / Next, which is the reason the drawn pager is built at all.
 */
export function paginateReviewRows<T>(
  rows: readonly T[],
  page: number,
  pageSize: number = MANUAL_REVIEW_PAGE_SIZE,
): ManualReviewPage<T> {
  const total = rows.length;
  const size = pageSize > 0 ? pageSize : MANUAL_REVIEW_PAGE_SIZE;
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
 * The footer's row window. "Flagged" is the figure that was actually counted:
 * these are the rows this card's filters selected from the dashboard snapshot, not
 * every flagged report the server holds - the payload carries no server pagination
 * for items, so no larger total may be implied here.
 */
export function reviewRowWindowText(shown: ManualReviewPage<unknown>): string {
  if (shown.total === 0) return 'No flagged items to show';
  return `${shown.start}\u2013${shown.end} of ${shown.total} flagged items shown`;
}

/** A stable key: the reference is normally present; the index keeps it unique. */
export function reviewRowKey(row: unknown, index: number): string {
  return optionalText(asRecord(row).id) ?? `review:${index}`;
}

/** The row control's accessible name - the reference AND the item it selects. */
export function reviewOpenLabel(row: unknown): string {
  return `Open flagged item ${reviewReference(row)}: ${reviewItemName(row)}`;
}

