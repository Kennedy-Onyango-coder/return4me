// =============================================================================
// STEP 5 (GROUP H - item 3, Ledger) - THE DRAWN LEDGER BOARD'S ARITHMETIC.
// =============================================================================
// The drawing
// (design/return4me-design-handoff/reference/jsx/AdminOps--ledger.tsx) puts a
// search box, five quick-filter chips, a Period select and a paged footer around
// its table. The live console's Ledger tab renders the transactions the bulk
// dashboard read already returned (`dashboardData.ledger`), and that payload
// carries no filtering or paging parameters at all: there is no ledger list
// endpoint, no `offset`, no `limit`, no total.
//
// So every function below is PURE PRESENTATION over rows that are already in
// memory. Nothing here issues a request, changes a stored value, or widens what
// may be read; the only thing that can change is which of the LOADED rows are on
// screen. That distinction is stated in the filter card's own copy, so an
// operator can never mistake a narrowed view for a narrowed ledger.
//
// The classification is not re-invented either: direction comes from the
// existing, tested `ledgerEntryIconKind` (`settlement/ledgerPresentation.ts`), so
// a chip can never disagree with the icon printed on the row.
// =============================================================================

import { ledgerEntryIconKind, type LedgerIconKind } from '../settlement/ledgerPresentation';

/**
 * One row of `dashboardData.ledger` exactly as `toAdminSafeLedgerEntry` ships it
 * (src/services/adminSafeViews.ts): id, claim_id, type, amount, status,
 * created_at - and nothing else. The table and the drawer read only these.
 */
export interface LedgerRow {
  id?: unknown;
  claim_id?: unknown;
  type?: unknown;
  amount?: unknown;
  status?: unknown;
  created_at?: unknown;
}

/** `all` plus the four classes `ledgerEntryIconKind` can return. */
export type LedgerDirectionFilter = 'all' | LedgerIconKind;

export interface LedgerFilterState {
  /** Free text over the row's reference and its claim id. */
  search: string;
  /** The row's money direction - the same classification as its icon. */
  direction: LedgerDirectionFilter;
  /** '' (any time) or one of the four drawn presets. */
  period: string;
}

export const EMPTY_LEDGER_FILTERS: LedgerFilterState = {
  search: '',
  direction: 'all',
  period: '',
};

/**
 * Rows per page. The console's server-side lists use 25, so the drawn footer
 * pages the already-loaded window in the size an operator is used to.
 */
export const LEDGER_PAGE_SIZE = 25;

/**
 * The drawn chip row, in drawing order: "All" plus one chip per direction.
 *
 * The labels are the words the ledger already prints in its own cells
 * (`ledgerAmountDirectionLabel`): "Money in", "Money out", "Platform share",
 * "Ledger entry". The drawing's own chip row filters settlement STAGES
 * (automatic payout due / blocked / payout processing / completed); those stages
 * belong to the settlement queue, which the console renders as its own card with
 * real money controls, not to a transaction row. Filtering the transaction table
 * by a settlement stage would silently empty it, so the chips filter what these
 * rows actually are.
 */
export const LEDGER_QUICK_FILTERS: readonly {
  key: string;
  label: string;
  direction: LedgerDirectionFilter;
}[] = [
  { key: 'all', label: 'All', direction: 'all' },
  { key: 'inbound', label: 'Money in', direction: 'inbound' },
  { key: 'outbound', label: 'Money out', direction: 'outbound' },
  { key: 'platform-share', label: 'Platform share', direction: 'fee' },
  { key: 'other', label: 'Ledger entry', direction: 'neutral' },
];

/** The drawn Period presets, in drawing order after the "any time" default. */
export const LEDGER_PERIOD_OPTIONS: readonly { value: string; label: string }[] = [
  { value: '', label: 'Any time' },
  { value: 'today', label: 'Today' },
  { value: 'last7', label: 'Last 7 days' },
  { value: 'last30', label: 'Last 30 days' },
  { value: 'thisYear', label: 'This year' },
];

/** True when any filter would narrow the loaded rows. */
export function hasActiveLedgerFilters(filters: LedgerFilterState): boolean {
  return Boolean(filters.search.trim() || filters.direction !== 'all' || filters.period);
}

/** Local midnight of the day `ms` falls in. */
function startOfLocalDay(ms: number): number {
  const date = new Date(ms);
  date.setHours(0, 0, 0, 0);
  return date.getTime();
}

/** Local midnight `days` days before the day `ms` falls in. */
function startOfLocalDayBefore(ms: number, days: number): number {
  const date = new Date(ms);
  date.setDate(date.getDate() - days);
  return startOfLocalDay(date.getTime());
}

/**
 * The closed instant window a preset describes, ending NOW.
 *
 * `from: null` means "no lower bound", which is what the empty preset means
 * too: the console never silently narrows a list the operator has not narrowed.
 */
export function ledgerDateWindow(
  preset: string,
  now: number = Date.now(),
): { from: number | null; to: number | null } {
  switch (preset) {
    case 'today':
      return { from: startOfLocalDay(now), to: now };
    case 'last7':
      return { from: startOfLocalDayBefore(now, 6), to: now };
    case 'last30':
      return { from: startOfLocalDayBefore(now, 29), to: now };
    case 'thisYear':
      return { from: new Date(new Date(now).getFullYear(), 0, 1).getTime(), to: now };
    default:
      return { from: null, to: null };
  }
}

/**
 * `created_at` as a comparable instant, or NULL when the payload did not carry a
 * readable one. An unreadable time is never treated as "now": with a window
 * active it is excluded rather than guessed into the window, which is the same
 * fail-closed reading `settlementQueueStates.ts` applies to `settle_at`.
 */
function readCreatedAt(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (value instanceof Date) {
    const time = value.getTime();
    return Number.isNaN(time) ? null : time;
  }
  if (typeof value !== 'string') return null;
  const text = value.trim();
  if (text === '') return null;
  const parsed = Date.parse(text);
  return Number.isNaN(parsed) ? null : parsed;
}

/**
 * The rows that survive the current filters. Pure and total: a malformed row is
 * simply kept when no filter applies and dropped when one does - it never throws.
 */
export function filterLedgerRows(
  rows: readonly LedgerRow[],
  filters: LedgerFilterState,
  now: number = Date.now(),
): LedgerRow[] {
  const term = filters.search.trim().toLowerCase();
  const window = ledgerDateWindow(filters.period, now);

  return rows.filter((row) => {
    if (filters.direction !== 'all' && ledgerEntryIconKind(row) !== filters.direction) {
      return false;
    }
    if (term) {
      const reference = typeof row.id === 'string' ? row.id.toLowerCase() : '';
      const claim = typeof row.claim_id === 'string' ? row.claim_id.toLowerCase() : '';
      if (!reference.includes(term) && !claim.includes(term)) return false;
    }
    if (window.from !== null || window.to !== null) {
      const at = readCreatedAt(row.created_at);
      if (at === null) return false;
      if (window.from !== null && at < window.from) return false;
      if (window.to !== null && at > window.to) return false;
    }
    return true;
  });
}

export interface LedgerPage {
  /** The rows on this page, already sliced. */
  rows: LedgerRow[];
  /** The page actually shown, clamped into `1..pageCount`. */
  page: number;
  pageCount: number;
  /** 1-based index of the first row on the page (0 when there is none). */
  start: number;
  /** 1-based index of the last row on the page (0 when there is none). */
  end: number;
  total: number;
}

/**
 * Slice the filtered rows. Every page is reachable through the drawn
 * Previous/Next controls, so nothing is hidden - the footer states the window.
 */
export function paginateLedgerRows(
  rows: readonly LedgerRow[],
  page: number,
  pageSize: number = LEDGER_PAGE_SIZE,
): LedgerPage {
  const total = rows.length;
  const size = pageSize > 0 ? pageSize : LEDGER_PAGE_SIZE;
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
 * The footer's row window, in the drawing's words ("5 of 5 shown"). "loaded" is
 * deliberate: these are the rows this console has, not the whole ledger.
 */
export function ledgerRowWindowText(shown: LedgerPage): string {
  if (shown.total === 0) return 'No loaded transactions to show';
  return `Showing ${shown.start}\u2013${shown.end} of ${shown.total} loaded transactions`;
}

/** The line under the filter card: how many of the LOADED rows match. */
export function ledgerMatchText(shown: number, loaded: number): string {
  if (loaded === 0) return 'This dashboard read returned no ledger transactions';
  if (shown === loaded) return `All ${loaded} loaded transactions shown`;
  return `${shown} of ${loaded} loaded transactions match`;
}

/** The row-reference control's accessible name. */
export function ledgerEntryOpenLabel(entry: LedgerRow): string {
  const reference = typeof entry.id === 'string' && entry.id !== '' ? entry.id : 'unknown reference';
  return `Open ledger entry ${reference}`;
}
