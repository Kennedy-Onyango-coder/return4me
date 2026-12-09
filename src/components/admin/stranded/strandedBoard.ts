// STEP 10 (GROUP H - item 9, Stranded Items) - THE DRAWN BOARD'S READ MODEL (PURE).
// =============================================================================
// The drawing (design/return4me-design-handoff/reference/jsx/AdminOps--stranded.tsx)
// paints a four-tile KPI strip, a filter card (search, three chips, a `Period`
// select and `Export CSV`), ONE card holding a six-column table - Reference /
// Item / Hub holding it / Administrative unit / Assigned / Custody, printed as a
// verdict pill - with a footer strip and a pager, and a 300px `<aside>` for the
// selected item with one action, `Return to queue`.
//
// WHAT THIS MODULE IS ALLOWED TO DECIDE
//   Only labels. It never requests, re-sorts a server order, filters server-side
//   or acts. The rows are the ones the section already read from
//   GET /api/admin/stranded-items, and the panel beside the table reads the same
//   row the table printed. The rules it exists to keep honest:
//
//   1. THE DRAWN `Item` COLUMN CANNOT BE BUILT, SO IT IS NOT FAKED.
//      `StrandedQueueViewRow` carries the item's REFERENCE, status, county,
//      administrative unit and the hub/custody facts - and no name for the thing
//      itself. The drawn pair `Reference / Item` therefore collapses to the single
//      Reference column this board uses as its row header, and that cell carries
//      the row's own status beneath it. Recorded in docs/drawing-corrections.md; a
//      name would need a new field on the server response, which this slice may not
//      add.
//
//   2. THE VERDICT IS THE SERVER'S, AND IT HAS THREE STATES, NOT TWO.
//      `canRelease` is the server's `releasable` flag copied through; it is NOT the
//      negation of `reviewRequired` (the API client maps both independently). A row
//      that is neither releasable nor awaiting a custody decision would be a lie if
//      printed as "Safe to return now", so it says "Cannot be returned from here".
//
//   3. MISSING IS NOT EMPTY. A value the row does not carry prints the visible
//      STRANDED_NOT_RECORDED marker - never a blank cell (which reads as "nothing
//      here") and never a zero.
//
//   4. NOTHING HERE CLAIMS A FIGURE THE SERVER DID NOT REPORT. The KPI strip prints
//      the server's own totals; only when the read carried none does it count the
//      loaded rows, and then each tile says it is counting the loaded rows.
// =============================================================================
import type { AdminKpiItem } from '../shared/AdminKpiStrip';
import {
  STRANDED_NOT_RECORDED,
  type StrandedQueueTotalsView,
  type StrandedQueueViewRow,
} from '../../../services/adminStrandedItemsApi';

/** Loaded rows per page - the size the console's other row boards use. */
export const STRANDED_PAGE_SIZE = 25;

/** Printed when the row's reference is genuinely absent. Never blank. */
export const STRANDED_REFERENCE_MISSING_TEXT = 'Reference not recorded';

/** A trimmed, non-empty string, or null. Numbers are never coerced to text. */
function text(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

// -----------------------------------------------------------------------------
// THE SIX DRAWN CELLS
// -----------------------------------------------------------------------------
/** The row header: the item's reference, or the explicit missing marker. */
export function strandedReference(row: StrandedQueueViewRow): string {
  return text(row.itemId) ?? STRANDED_REFERENCE_MISSING_TEXT;
}

/** The item's status in the server's own words (`Awaiting drop-off`, ...). */
export function strandedStatusLabel(row: StrandedQueueViewRow): string {
  return text(row.statusLabel) ?? text(row.status)?.replaceAll('_', ' ') ?? STRANDED_NOT_RECORDED;
}

/** The hub holding the item - the server's own fallback, never blank. */
export function strandedHubName(row: StrandedQueueViewRow): string {
  return text(row.agentName) ?? STRANDED_NOT_RECORDED;
}

/** The hub's standing as the server classified it (`Suspended`, ...). */
export function strandedHubStanding(row: StrandedQueueViewRow): string {
  return text(row.agentStanding?.label) ?? STRANDED_NOT_RECORDED;
}

/** The hub id, when the row still carries one. */
export function strandedHubId(row: StrandedQueueViewRow): string | null {
  return text(row.agentId);
}

/** The administrative unit, or the visible marker. */
export function strandedAdministrativeUnit(row: StrandedQueueViewRow): string {
  return text(row.administrativeUnitId) ?? STRANDED_NOT_RECORDED;
}

/** The unit's county, or the visible marker (printed as a sub-line). */
export function strandedCounty(row: StrandedQueueViewRow): string {
  return text(row.countyLabel) ?? STRANDED_NOT_RECORDED;
}

/** When the newest assignment happened, in the server's formatted words. */
export function strandedAssignedText(row: StrandedQueueViewRow): string {
  return text(row.assignedAtLabel) ?? STRANDED_NOT_RECORDED;
}

/** How long the assignment has stood (`3 days 4 hours`, `less than an hour`). */
export function strandedAgeText(row: StrandedQueueViewRow): string {
  return text(row.ageLabel) ?? STRANDED_NOT_RECORDED;
}

/** What the platform can say about the item's physical custody. */
export function strandedCustodyLabel(row: StrandedQueueViewRow): string {
  return text(row.custody?.label) ?? STRANDED_NOT_RECORDED;
}

/** The server's own custody sentence. Never invented here. */
export function strandedCustodyNote(row: StrandedQueueViewRow): string | null {
  return text(row.custody?.note);
}

// -----------------------------------------------------------------------------
// THE VERDICT - three states, because the server's two flags are independent
// -----------------------------------------------------------------------------
export type StrandedVerdict = 'releasable' | 'review' | 'blocked';

/**
 * Which of the three states this row is in.
 *
 *   releasable - the server's `releasable` is true: the console may offer the one
 *                action;
 *   review     - the server requires a human custody decision first;
 *   blocked    - neither flag: the row cannot be returned from this screen, and
 *                printing "safe to return" here would offer an action the server
 *                refuses.
 */
export function strandedVerdict(row: StrandedQueueViewRow): StrandedVerdict {
  if (row.canRelease) return 'releasable';
  if (row.reviewRequired) return 'review';
  return 'blocked';
}

/** The drawn pill's words for that state. */
export function strandedVerdictText(row: StrandedQueueViewRow): string {
  const verdict = strandedVerdict(row);
  if (verdict === 'releasable') return 'Safe to return now';
  if (verdict === 'review') return 'Needs a human custody decision';
  return 'Cannot be returned from here';
}

/** Badge tone: only the releasable state is green. */
export function strandedVerdictVariant(
  row: StrandedQueueViewRow,
): 'success' | 'warning' | 'danger' {
  const verdict = strandedVerdict(row);
  if (verdict === 'releasable') return 'success';
  if (verdict === 'review') return 'warning';
  return 'danger';
}

/**
 * The panel's note - the drawn `div.bn` sentence, in the only words that are true
 * of THIS row: an unreadable hub changes nothing and says so, the server's refusal
 * is quoted rather than paraphrased, and the drawn sentence is used only where the
 * server has actually said the row may be returned.
 */
export function strandedPanelNote(row: StrandedQueueViewRow): string {
  if (!row.agentFound) {
    return 'The hub record could not be read, so its standing is unverified and nothing is offered for this item.';
  }
  const refusal = text(row.refusal);
  if (refusal) return refusal;
  if (strandedVerdict(row) === 'releasable') {
    return 'The hub cannot act. Returning the item lets the system assign another hub.';
  }
  return 'Nothing is offered for this item from this screen. Read the custody facts before acting, and arrange any physical handover separately.';
}

/** The `RECORD` block's hub line: whether the hub's own record could be read. */
export function strandedHubRecordText(row: StrandedQueueViewRow): string {
  return row.agentFound
    ? `Hub record read; standing ${strandedHubStanding(row)}.`
    : 'Hub record could not be read, so its standing is unverified.';
}

/** The `RECORD` block's verdict line - the server's raw flag, in words. */
export function strandedReleaseVerdictText(row: StrandedQueueViewRow): string {
  return row.canRelease
    ? 'The server classifies this item as releasable now.'
    : 'The server does not classify this item as releasable now.';
}

// -----------------------------------------------------------------------------
// THE DRAWN KPI STRIP
// -----------------------------------------------------------------------------
export interface StrandedQueueSummary {
  stranded: number;
  releasable: number;
  /** Rows awaiting a human custody decision. */
  custodyReview: number;
  /** Distinct hubs holding at least one stranded item. */
  hubs: number;
  /** Where the four figures came from - the server's totals, or the loaded rows. */
  source: 'server' | 'rows';
}

/**
 * The four drawn tiles' figures.
 *
 * The server's totals win whenever the read carried usable ones: they classify the
 * WHOLE queue, while the rows are only what this console could read. Counting the
 * rows is the fallback, and it is labelled as such so a row count can never pass
 * for the server's classification of everything.
 */
export function summarizeStrandedQueue(
  rows: readonly StrandedQueueViewRow[],
  totals: StrandedQueueTotalsView | null = null,
): StrandedQueueSummary {
  if (totals) {
    return {
      stranded: totals.stranded,
      releasable: totals.releasable,
      custodyReview: totals.custodyReviewRequired,
      hubs: totals.hubs,
      source: 'server',
    };
  }
  const hubs = new Set<string>();
  let releasable = 0;
  let custodyReview = 0;
  for (const row of rows) {
    const verdict = strandedVerdict(row);
    if (verdict === 'releasable') releasable += 1;
    if (verdict === 'review') custodyReview += 1;
    const hubId = strandedHubId(row);
    if (hubId) hubs.add(hubId);
  }
  return { stranded: rows.length, releasable, custodyReview, hubs: hubs.size, source: 'rows' };
}

/** The four drawn tiles, in the drawing's order. */
export function strandedQueueTiles(summary: StrandedQueueSummary): AdminKpiItem[] {
  const hint = summary.source === 'rows' ? 'counted from the loaded rows' : undefined;
  return [
    { key: 'stranded', label: 'Stranded items', value: String(summary.stranded), tone: 'attention', hint },
    { key: 'safe-to-return', label: 'Safe to return now', value: String(summary.releasable), hint },
    {
      key: 'human-decision',
      label: 'Need a human decision',
      value: String(summary.custodyReview),
      tone: 'risk',
      hint,
    },
    { key: 'hubs', label: 'Hubs affected', value: String(summary.hubs), hint },
  ];
}

// -----------------------------------------------------------------------------
// THE DRAWN FILTER CARD
// -----------------------------------------------------------------------------
/**
 * The three chips the drawing prints: All / Safe to return now / Needs a human
 * custody decision.
 *
 * Each one selects a state THIS table can show - all three are row states the
 * server already classified - so no chip can empty the table by selecting a queue
 * that is not rendered here. A row in the third verdict state (neither releasable
 * nor awaiting a decision) appears under `All`, which is the only chip that claims
 * to show everything.
 *
 * The drawing's `Period` select has no live counterpart: this queue is "what is
 * stranded NOW", and a date window over the loaded rows would let an operator read
 * a filtered list as proof that nothing older is stranded. `Export CSV` has none
 * either - no export route exists, and a browser-side CSV of a custody queue is
 * data egress with no audit row. Both are recorded in docs/drawing-corrections.md.
 */
export type StrandedQuickFilter = 'all' | 'releasable' | 'review';

export const STRANDED_QUICK_FILTERS: readonly {
  key: StrandedQuickFilter;
  label: string;
}[] = [
  { key: 'all', label: 'All' },
  { key: 'releasable', label: 'Safe to return now' },
  { key: 'review', label: 'Needs a human custody decision' },
];

/** True when a row is in the state a chip selects. An unknown chip matches all. */
export function strandedMatchesQuick(
  row: StrandedQueueViewRow,
  quick: StrandedQuickFilter,
): boolean {
  if (quick === 'releasable') return strandedVerdict(row) === 'releasable';
  if (quick === 'review') return strandedVerdict(row) === 'review';
  return true;
}

/**
 * The drawn search ("Search by reference or hub"), narrowed to fields this row
 * actually carries: the reference, the hub's name and id, and the administrative
 * unit / county the hub files under. An empty query matches everything.
 */
export function strandedMatchesSearch(row: StrandedQueueViewRow, query: string): boolean {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  const haystack = [
    strandedReference(row),
    strandedHubName(row),
    strandedHubId(row) ?? '',
    strandedAdministrativeUnit(row),
    strandedCounty(row),
  ];
  return haystack.some((value) => value.toLowerCase().includes(needle));
}

/** Both drawn narrowing controls, applied in one place. */
export function filterStrandedRows(
  rows: readonly StrandedQueueViewRow[],
  filters: { search: string; quick: StrandedQuickFilter },
): StrandedQueueViewRow[] {
  return rows.filter(
    (row) => strandedMatchesSearch(row, filters.search) && strandedMatchesQuick(row, filters.quick),
  );
}

/** True when either drawn control would narrow the loaded rows. */
export function strandedHasActiveFilters(filters: {
  search: string;
  quick: StrandedQuickFilter;
}): boolean {
  return Boolean(filters.search.trim() || filters.quick !== 'all');
}

// -----------------------------------------------------------------------------
// PAGING - the drawn footer strip + Previous / Next
// -----------------------------------------------------------------------------
export interface StrandedPage<T> {
  rows: T[];
  page: number;
  pageCount: number;
  start: number;
  end: number;
  total: number;
}

/** Slice the already-filtered rows. Nothing is dropped: every row stays reachable. */
export function paginateStranded<T>(
  rows: readonly T[],
  page: number,
  pageSize: number = STRANDED_PAGE_SIZE,
): StrandedPage<T> {
  const total = rows.length;
  const size = pageSize > 0 ? pageSize : STRANDED_PAGE_SIZE;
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
 * The footer's row window. "Loaded" is deliberate: these are the rows this read
 * returned, and the queue has no server pagination, so no total may be implied
 * beyond what loaded.
 */
export function strandedRowWindowText(shown: StrandedPage<unknown>): string {
  if (shown.total === 0) return 'No loaded items to show';
  return `Showing ${shown.start}\u2013${shown.end} of ${shown.total} loaded items`;
}

/** A stable key: the reference is normally present; the index keeps it unique. */
export function strandedRowKey(row: StrandedQueueViewRow, index: number): string {
  return text(row.itemId) ?? `stranded:${index}`;
}

/** The row control's accessible name - the reference AND the hub it sits at. */
export function strandedOpenLabel(row: StrandedQueueViewRow): string {
  return `Open stranded item ${strandedReference(row)} at ${strandedHubName(row)}`;
}
