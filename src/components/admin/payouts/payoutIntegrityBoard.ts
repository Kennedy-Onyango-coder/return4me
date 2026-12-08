// =============================================================================
// STEP 7 (GROUP H - item 5, Payout Integrity) - THE DRAWN BOARD'S MODEL (PURE).
// =============================================================================
// The drawing
// (design/return4me-design-handoff/reference/jsx/AdminOps--payout-integrity.tsx)
// opens with a four-tile KPI strip, then a filter card (search, five chips, a
// Period select, Export CSV), then a six-column table and a right-hand aside for
// the selected row.
//
// WHAT THE LIVE CONSOLE ACTUALLY HOLDS. This section reads ONE payload it already
// has - the bulk dashboard's agent rows - and the per-hub launch-policy verdict
// that comes with it (`payout_integrity` / `payout_eligibility`, mapped by
// ./payoutIntegrityPresentation.ts). There is no payout-integrity list endpoint,
// no offset, no limit and no total. The other two row kinds the drawing mixes into
// its table are DIFFERENT queues with their own guarded reads and their own money
// controls, and they keep the cards they already have:
//
//   * unresolved payouts  -> GET /api/admin/payout-reconciliation, behind the
//                            section's own disclosure (PayoutReconciliationPanel);
//   * destination changes -> the agent payout destination-change queue, read and
//                            actioned by AgentPayoutDestinationChangesPanel.
//
// Folding either into this table would move a money control away from the panel
// that guards it (the same rule the Ledger slice applied to settlements), so the
// table here carries the hub verdict rows and nothing else.
//
// So every function below is PURE PRESENTATION over rows already in memory.
// Nothing here issues a request, approves a change, retries a payout or widens
// what may be read; the only thing that can change is which of the LOADED hubs
// are on screen. The filter card says exactly that, so a narrowed view can never
// be mistaken for a narrowed queue.
//
// The counts are NOT re-derived either: `summarizePayoutIntegrity` already counts
// the rows the table was given and the tiles read that summary, so a figure above
// the table cannot disagree with the table below it.
// =============================================================================

import { formatMetricCount } from '../dashboard/adminOverviewMetrics';
import type { AdminKpiItem } from '../shared/AdminKpiStrip';
import type {
  PayoutIntegrityHubRow,
  PayoutIntegritySourceState,
  PayoutIntegritySummary,
} from './payoutIntegrityPresentation';

/**
 * The chips this board can honestly offer.
 *
 * The drawing reads All / Eligible / Cannot be paid / Needs provider check /
 * Pending approval. The last two describe the OTHER two queues - a payout row
 * whose provider outcome is unconfirmed, and a destination-change request waiting
 * for an administrator - which are not rows of this table, so filtering this table
 * by them would silently empty it. Those queues keep their own cards below the
 * board and their own counts.
 *
 * The fourth chip is the state this console must never hide: a row whose verdict
 * it could not read at all. `cannot-be-paid` INCLUDES those rows, deliberately,
 * because that is exactly how the section's own summary counts them
 * (`notPayable = total - payable`): nothing unreadable is ever counted as payable.
 */
export type PayoutIntegrityQuickFilter = 'all' | 'eligible' | 'cannot-be-paid' | 'unreadable';

export interface PayoutIntegrityFilterState {
  /** Free text over the hub name, the hub reference and the MASKED destination. */
  search: string;
  /** One of the four chip states. */
  verdict: PayoutIntegrityQuickFilter;
}

export const EMPTY_PAYOUT_INTEGRITY_FILTERS: PayoutIntegrityFilterState = {
  search: '',
  verdict: 'all',
};

/** Hub rows per page - the size the console's other loaded-row boards use. */
export const PAYOUT_INTEGRITY_PAGE_SIZE = 25;

/** The chip row, in drawing order (see the note above about the last two). */
export const PAYOUT_INTEGRITY_QUICK_FILTERS: readonly {
  key: string;
  label: string;
  verdict: PayoutIntegrityQuickFilter;
}[] = [
  { key: 'all', label: 'All', verdict: 'all' },
  { key: 'eligible', label: 'Eligible', verdict: 'eligible' },
  { key: 'cannot-be-paid', label: 'Cannot be paid', verdict: 'cannot-be-paid' },
  { key: 'unreadable', label: 'Verdict unreadable', verdict: 'unreadable' },
];

/** True when any filter would narrow the loaded rows. */
export function hasActivePayoutIntegrityFilters(filters: PayoutIntegrityFilterState): boolean {
  return Boolean(filters.search.trim() || filters.verdict !== 'all');
}

/** True when the row is in the verdict state a chip selects. */
function matchesVerdict(row: PayoutIntegrityHubRow, verdict: PayoutIntegrityQuickFilter): boolean {
  switch (verdict) {
    case 'eligible':
      return row.eligible;
    case 'cannot-be-paid':
      return !row.eligible;
    case 'unreadable':
      return row.verdictUnreadable;
    default:
      return true;
  }
}

/**
 * The rows that survive the current filters. Pure and total.
 *
 * The search covers exactly the three things an operator can see on the row: the
 * hub name, the hub reference and the MASKED destination. It cannot search a phone
 * number, because this screen is never sent one.
 */
export function filterPayoutIntegrityRows(
  rows: readonly PayoutIntegrityHubRow[],
  filters: PayoutIntegrityFilterState,
): PayoutIntegrityHubRow[] {
  const term = filters.search.trim().toLowerCase();

  return rows.filter((row) => {
    if (!matchesVerdict(row, filters.verdict)) return false;
    if (term) {
      const haystack = [row.businessName, row.agentId ?? '', row.destinationMasked]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(term)) return false;
    }
    return true;
  });
}

export interface PayoutIntegrityPage {
  /** The rows on this page, already sliced. */
  rows: PayoutIntegrityHubRow[];
  /** The page actually shown, clamped into `1..pageCount`. */
  page: number;
  pageCount: number;
  /** 1-based index of the first row on the page (0 when there is none). */
  start: number;
  /** 1-based index of the last row on the page (0 when there is none). */
  end: number;
  total: number;
}

/** Slice the filtered rows; every page stays reachable through Previous/Next. */
export function paginatePayoutIntegrityRows(
  rows: readonly PayoutIntegrityHubRow[],
  page: number,
  pageSize: number = PAYOUT_INTEGRITY_PAGE_SIZE,
): PayoutIntegrityPage {
  const total = rows.length;
  const size = pageSize > 0 ? pageSize : PAYOUT_INTEGRITY_PAGE_SIZE;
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
 * The footer's row window, in the drawing's words ("4 of 4 shown"). "loaded" is
 * deliberate: these are the hubs this console holds, not every hub that exists.
 */
export function payoutIntegrityRowWindowText(shown: PayoutIntegrityPage): string {
  if (shown.total === 0) return 'No loaded hubs to show';
  return `Showing ${shown.start}\u2013${shown.end} of ${shown.total} loaded hubs`;
}

/** The line under the filter card: how many of the LOADED rows match. */
export function payoutIntegrityMatchText(
  shown: number,
  loaded: number,
  source: PayoutIntegritySourceState = 'read',
): string {
  // An unread list is not an empty list: no matching figure may be printed for it.
  if (source === 'unreadable') return 'The hub list was not read, so nothing can be matched';
  if (loaded === 0) return 'This dashboard read returned no hubs';
  if (shown === loaded) return `All ${loaded} loaded hubs shown`;
  return `${shown} of ${loaded} loaded hubs match`;
}

/** A stable key: the hub id is normally present; the index keeps it unique. */
export function payoutIntegrityRowKey(row: PayoutIntegrityHubRow, index: number): string {
  return row.agentId ?? `hub:${index}`;
}

/** The row-reference control's accessible name. */
export function payoutIntegrityHubOpenLabel(row: PayoutIntegrityHubRow): string {
  const reference = row.agentId ?? 'unknown reference';
  return `Open hub ${reference}`;
}

// -----------------------------------------------------------------------------
// The KPI strip
// -----------------------------------------------------------------------------

/**
 * The drawn four tiles, restated on facts this console actually holds.
 *
 *   HUBS ELIGIBLE      - `summary.payable`, counted from the rows the table was
 *                        given. No figure at all when the list was not read.
 *   CANNOT BE PAID     - `summary.notPayable`, the same count the section's own
 *                        sentence prints, so the two cannot disagree.
 *   UNRESOLVED PAYOUTS - the server's own `stats.unresolvedPayoutsCount`, read
 *                        through the shared read-out module: an unreported figure
 *                        is the em dash, never 0 (which would claim every payout
 *                        was reconciled).
 *   DESTINATION CHANGES- no figure, and it says why. That queue is read by
 *                        AgentPayoutDestinationChangesPanel, one page at a time,
 *                        and this screen holds no count for it; printing 0 would
 *                        claim the queue was checked and came back empty.
 *
 * Nothing here is pressable: a tile that looked like a control but did nothing
 * would be a control the console does not have.
 */
export function payoutIntegrityQueueTiles(
  summary: PayoutIntegritySummary,
  source: PayoutIntegritySourceState,
  unresolvedPayoutsCount: unknown,
): AdminKpiItem[] {
  const read = source === 'read';
  const unresolved = formatMetricCount(unresolvedPayoutsCount);
  const unreadHint = 'Unknown: the dashboard payload did not carry a readable list of hubs';

  return [
    {
      key: 'eligible',
      label: 'Hubs eligible',
      value: read ? String(summary.payable) : '\u2014',
      hint: read ? 'Hubs the launch payout policy would pay as they stand' : unreadHint,
    },
    {
      key: 'cannot-be-paid',
      label: 'Cannot be paid',
      value: read ? String(summary.notPayable) : '\u2014',
      hint: read
        ? `${summary.unreadable} of these carry a verdict this console cannot read`
        : unreadHint,
      tone: read && summary.notPayable > 0 ? 'risk' : 'neutral',
    },
    {
      key: 'unresolved-payouts',
      label: 'Unresolved payouts',
      value: unresolved.text,
      hint: unresolved.reported
        ? 'Provider outcome not confirmed complete; the rows are read behind the disclosure below'
        : 'This server build did not report a count; the rows are read behind the disclosure below',
      tone: unresolved.reported && Number(unresolved.text) > 0 ? 'attention' : 'neutral',
    },
    {
      key: 'destination-changes',
      label: 'Destination changes',
      value: '\u2014',
      hint: 'Not counted here: the change panel below reads its own queue when it loads',
    },
  ];
}

