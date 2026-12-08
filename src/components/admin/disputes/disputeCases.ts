// =============================================================================
// STEP 6 (GROUP H - item 4, Disputes & Refunds) - THE DRAWN CASE BOARD'S MODEL.
// =============================================================================
// The drawing
// (design/return4me-design-handoff/reference/jsx/AdminOps--disputes.tsx) opens with
// a four-tile KPI strip, then a filter card (search box, five quick-filter chips,
// a Period select), then a six-column case table and a right-hand aside for the
// selected case.
//
// The live console renders the disputes the bulk dashboard read already returned
// (`dashboardData.disputes`) and that payload carries no filtering, sorting or
// paging parameters: there is no dispute list endpoint, no `offset`, no `limit`
// and no total. POST /api/admin/disputes/resolve is the only dispute endpoint and
// it is unchanged by this slice.
//
// So every function below is PURE PRESENTATION over cases that are already in
// memory. Nothing here issues a request, resolves a dispute, or widens what may be
// read; the only thing that can change is which of the LOADED cases are on screen.
// The filter card says exactly that, so an operator can never mistake a narrowed
// view for a narrowed queue.
//
// The classification is not re-invented either. A dispute is resolved when the
// row carries `resolved_at` or `resolved_by` - the same two fields the console has
// always read - and the winner is the claimant whose `claim_id` equals the
// server-recorded `resolved_claim_id`, never array position.
// =============================================================================

import type { AdminKpiItem } from '../shared/AdminKpiStrip';

/**
 * One claimant exactly as `toAdminSafeDisputeView` (src/services/adminSafeViews.ts)
 * publishes it: a semantic `role`, the claim id, the claimant's phone, that claim's
 * status and - the field `resolveDispute()` itself uses - whether escrow was
 * actually paid. The panel and the table read only these.
 */
export interface DisputeClaimantRow {
  role: string;
  claim_id: string;
  owner_phone: string | null;
  claim_status: string | null;
  has_paid_escrow: boolean;
}

/**
 * One row of `dashboardData.disputes` exactly as the safe view ships it. The
 * sensitive evidence (`claimant_1_id_proof_url`, `claimant_2_id_proof_url`,
 * `admin_notes`) is deliberately absent from the bulk payload, so no field of it
 * may be printed here.
 */
export interface DisputeRow {
  id?: unknown;
  item_id?: unknown;
  created_at?: unknown;
  resolved_at?: unknown;
  resolved_by?: unknown;
  resolved_claim_id?: unknown;
  claimants?: unknown;
}

/** Which claimant the server recorded as the winner (null while undecided). */
export type DisputeWinner = 'original' | 'contesting' | null;

/**
 * One adjudicable case: the DTO plus the verdict facts the board needs, derived
 * ONCE here so the table, the aside and the tiles cannot disagree.
 */
export interface DisputeCase {
  /** `dispute.id`, or '' when the payload carried no usable one. */
  id: string;
  /** `dispute.item_id`, or '' - shown, never invented. */
  itemId: string;
  /** `created_at` as an instant, or null when unreadable (fail-closed). */
  raisedAtMs: number | null;
  /** `resolved_at` or `resolved_by` present: the dispute has been decided. */
  resolved: boolean;
  /** The claimant whose claim id equals `resolved_claim_id`. */
  winner: DisputeWinner;
  /** `resolved_claim_id` verbatim ('' when absent). */
  resolvedClaimId: string;
  /** `resolved_at` as an instant, or null. */
  resolvedAtMs: number | null;
  /** `resolved_by` verbatim ('' when absent): the acting administrator. */
  resolvedBy: string;
  /** Every claimant the server returned, in the server's order. */
  claimants: DisputeClaimantRow[];
  /** False when the payload returned no claimant details at all. */
  hasClaimants: boolean;
  /**
   * True when at least one claimant has no `claim_id`. Such a dispute cannot be
   * awarded from the console at all - `resolveDispute()` needs a claim id - so the
   * board reports it instead of offering a button that can only fail.
   */
  missingClaimIds: boolean;
  /** The original DTO, unchanged, for the resolve handler. */
  dispute: DisputeRow;
}

/** `value` as a comparable instant, or null when it is not a readable time. */
function readInstant(value: unknown): number | null {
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

/** A trimmed string field, or '' - never the literal "undefined". */
function readText(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

/** The claimant's role as the server names it ('original' | 'contesting'). */
function readRole(value: unknown): string {
  const role = readText(value);
  return role === 'original' || role === 'contesting' ? role : '';
}

/** One claimant, narrowed to the five published fields. */
function readClaimant(raw: any): DisputeClaimantRow {
  return {
    role: readRole(raw?.role),
    claim_id: readText(raw?.claim_id),
    owner_phone: typeof raw?.owner_phone === 'string' ? raw.owner_phone : null,
    claim_status: typeof raw?.claim_status === 'string' ? raw.claim_status : null,
    has_paid_escrow: raw?.has_paid_escrow === true,
  };
}

/**
 * Normalise `dashboardData.disputes` into adjudicable cases. Total and pure: a
 * malformed row becomes a case with empty fields rather than throwing, because a
 * board that renders nothing teaches an operator less than one that shows the row
 * and says what is missing.
 */
export function toDisputeCases(rows: unknown): DisputeCase[] {
  if (!Array.isArray(rows)) return [];
  return rows.map((raw: any) => {
    const dispute: DisputeRow = raw && typeof raw === 'object' ? raw : {};
    const claimants = Array.isArray(dispute.claimants)
      ? dispute.claimants.map(readClaimant)
      : [];
    const resolvedClaimId = readText(dispute.resolved_claim_id);
    const resolvedAtMs = readInstant(dispute.resolved_at);
    const resolvedBy = readText(dispute.resolved_by);
    const winnerClaimant =
      resolvedClaimId === ''
        ? null
        : claimants.find((claimant) => claimant.claim_id === resolvedClaimId) ?? null;
    const winner = winnerClaimant
      ? winnerClaimant.role === 'original'
        ? 'original'
        : 'contesting'
      : null;

    return {
      id: readText(dispute.id),
      itemId: readText(dispute.item_id),
      raisedAtMs: readInstant(dispute.created_at),
      // The console's own definition, unchanged: either durable column decides.
      resolved: resolvedAtMs !== null || resolvedBy !== '' || readText(dispute.resolved_at) !== '',
      winner,
      resolvedClaimId,
      resolvedAtMs,
      resolvedBy,
      claimants,
      hasClaimants: claimants.length > 0,
      missingClaimIds: claimants.some((claimant) => claimant.claim_id === ''),
      dispute,
    } satisfies DisputeCase;
  });
}

/** The full label the claimant panel prints for a role. */
export function disputeClaimantRoleLabel(role: string): string {
  return role === 'original' ? 'Claimant A — original claim' : 'Claimant B — contesting claim';
}

/** The short role label used on buttons and in the table. */
export function disputeClaimantRoleShort(role: string): string {
  return role === 'original' ? 'Claimant A' : 'Claimant B';
}

/** 'Resolved' / 'Open' - the two words the console has always printed. */
export function disputeStateLabel(entry: DisputeCase): string {
  return entry.resolved ? 'Resolved' : 'Open';
}

/** The shared badge variant for that state (never a raw palette class). */
export function disputeStateVariant(entry: DisputeCase): 'neutral' | 'warning' {
  return entry.resolved ? 'neutral' : 'warning';
}

/** "Awarded to Claimant A" when the server recorded a winner, else ''. */
export function disputeWinnerLabel(entry: DisputeCase): string {
  if (!entry.resolved || entry.winner === null) return '';
  return `Awarded to ${disputeClaimantRoleShort(entry.winner)}`;
}

/** The 'Raised on' cell: the local rendering of `created_at`, or an em dash. */
export function disputeRaisedAtLabel(entry: DisputeCase): string {
  return entry.raisedAtMs === null ? '—' : new Date(entry.raisedAtMs).toLocaleString();
}

// -----------------------------------------------------------------------------
// Filters
// -----------------------------------------------------------------------------

/**
 * `all` plus the four states an ownership dispute can be in once the server has
 * decided it: still open, resolved in favour of the original claimant, or
 * resolved in favour of the contesting one.
 *
 * The drawing's chip row reads All / Open / Resolved / Outcome unknown /
 * Refunding. The last two describe the REFUND RECONCILIATION queue (claims locked
 * in `refunding` whose provider outcome is unknown), which the console renders as
 * its own guarded card with its own two actions - not as an ownership dispute row.
 * Filtering this table by a refund state would silently empty it, so the chips
 * filter what these rows actually are.
 */
export type DisputeQuickFilter =
  | 'all'
  | 'open'
  | 'resolved'
  | 'awarded-original'
  | 'awarded-contesting';

export interface DisputeFilterState {
  /** Free text over the dispute id, item id, claim ids and claimant phones. */
  search: string;
  /** One of the five chip states. */
  state: DisputeQuickFilter;
  /** '' (any time) or one of the four presets. */
  period: string;
}

export const EMPTY_DISPUTE_FILTERS: DisputeFilterState = {
  search: '',
  state: 'all',
  period: '',
};

/** Cases per page - the size the console's server-side lists already use. */
export const DISPUTE_PAGE_SIZE = 25;

/** The chip row, in drawing order. */
export const DISPUTE_QUICK_FILTERS: readonly {
  key: string;
  label: string;
  state: DisputeQuickFilter;
}[] = [
  { key: 'all', label: 'All', state: 'all' },
  { key: 'open', label: 'Open', state: 'open' },
  { key: 'resolved', label: 'Resolved', state: 'resolved' },
  { key: 'awarded-a', label: 'Awarded to Claimant A', state: 'awarded-original' },
  { key: 'awarded-b', label: 'Awarded to Claimant B', state: 'awarded-contesting' },
];

/**
 * The drawn Period presets. The window semantics are the same closed window the
 * ledger board's presets use (local midnight start, ending at "now"), restated
 * here rather than imported so one board's control can never change under
 * another board.
 */
export const DISPUTE_PERIOD_OPTIONS: readonly { value: string; label: string }[] = [
  { value: '', label: 'Any time' },
  { value: 'today', label: 'Today' },
  { value: 'last7', label: 'Last 7 days' },
  { value: 'last30', label: 'Last 30 days' },
  { value: 'thisYear', label: 'This year' },
];

/** True when any filter would narrow the loaded cases. */
export function hasActiveDisputeFilters(filters: DisputeFilterState): boolean {
  return Boolean(filters.search.trim() || filters.state !== 'all' || filters.period);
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
 * The closed instant window a preset describes, ending NOW. `from: null` means
 * "no lower bound", which is also what the empty preset means: the console never
 * silently narrows a list the operator has not narrowed.
 */
export function disputeDateWindow(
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

/** True when the case is in the state a chip selects. */
function matchesState(entry: DisputeCase, state: DisputeQuickFilter): boolean {
  switch (state) {
    case 'open':
      return !entry.resolved;
    case 'resolved':
      return entry.resolved;
    case 'awarded-original':
      return entry.resolved && entry.winner === 'original';
    case 'awarded-contesting':
      return entry.resolved && entry.winner === 'contesting';
    default:
      return true;
  }
}

/**
 * The cases that survive the current filters. Pure and total: a case whose
 * `created_at` is unreadable is excluded by an active window rather than guessed
 * into it - the same fail-closed reading the ledger board applies.
 */
export function filterDisputeCases(
  cases: readonly DisputeCase[],
  filters: DisputeFilterState,
  now: number = Date.now(),
): DisputeCase[] {
  const term = filters.search.trim().toLowerCase();
  const window = disputeDateWindow(filters.period, now);

  return cases.filter((entry) => {
    if (!matchesState(entry, filters.state)) return false;
    if (term) {
      const haystack = [
        entry.id,
        entry.itemId,
        entry.resolvedClaimId,
        ...entry.claimants.map((claimant) => claimant.claim_id),
        ...entry.claimants.map((claimant) => claimant.owner_phone ?? ''),
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(term)) return false;
    }
    if (window.from !== null || window.to !== null) {
      if (entry.raisedAtMs === null) return false;
      if (window.from !== null && entry.raisedAtMs < window.from) return false;
      if (window.to !== null && entry.raisedAtMs > window.to) return false;
    }
    return true;
  });
}

export interface DisputePage {
  /** The cases on this page, already sliced. */
  cases: DisputeCase[];
  /** The page actually shown, clamped into `1..pageCount`. */
  page: number;
  pageCount: number;
  /** 1-based index of the first case on the page (0 when there is none). */
  start: number;
  /** 1-based index of the last case on the page (0 when there is none). */
  end: number;
  total: number;
}

/** Slice the filtered cases; every page stays reachable through Previous/Next. */
export function paginateDisputeCases(
  cases: readonly DisputeCase[],
  page: number,
  pageSize: number = DISPUTE_PAGE_SIZE,
): DisputePage {
  const total = cases.length;
  const size = pageSize > 0 ? pageSize : DISPUTE_PAGE_SIZE;
  const pageCount = Math.max(1, Math.ceil(total / size));
  const requested = Number.isFinite(page) ? Math.trunc(page) : 1;
  const safePage = Math.min(Math.max(1, requested), pageCount);
  const cursor = (safePage - 1) * size;
  return {
    cases: cases.slice(cursor, cursor + size),
    page: safePage,
    pageCount,
    start: total === 0 ? 0 : cursor + 1,
    end: Math.min(cursor + size, total),
    total,
  };
}

/**
 * The footer's row window, in the drawing's words. "loaded" is deliberate: these
 * are the disputes this console holds, not every dispute that exists.
 */
export function disputeRowWindowText(shown: DisputePage): string {
  if (shown.total === 0) return 'No loaded disputes to show';
  return `Showing ${shown.start}\u2013${shown.end} of ${shown.total} loaded disputes`;
}

/** The line under the filter card: how many of the LOADED cases match. */
export function disputeMatchText(shown: number, loaded: number): string {
  if (loaded === 0) return 'This dashboard read returned no ownership disputes';
  if (shown === loaded) return `All ${loaded} loaded disputes shown`;
  return `${shown} of ${loaded} loaded disputes match`;
}

/** The row-reference control's accessible name. */
export function disputeCaseOpenLabel(entry: DisputeCase): string {
  const reference = entry.id === '' ? 'unknown reference' : entry.id;
  return `Open dispute ${reference}`;
}

// -----------------------------------------------------------------------------
// The KPI strip
// -----------------------------------------------------------------------------

/**
 * The drawn four tiles, restated on facts this console actually holds.
 *
 * The drawing reads OPEN DISPUTES / RESOLVED / REFUNDS TO RECONCILE / OUTCOME
 * UNKNOWN. The first three are counts of loaded rows (the third only once the
 * refund-reconciliation read has succeeded - before that it must not print a
 * figure, because "0" would claim a queue was checked). The fourth is replaced:
 * every row of the reconciliation queue is by definition an UNKNOWN outcome, so
 * that tile would print the same number twice. It becomes the count of disputes
 * the console CANNOT adjudicate - the claimants whose claim ids never came back -
 * which is the operational question this board has to answer.
 */
export function disputeQueueTiles(
  cases: readonly DisputeCase[],
  refundsToReconcile: number | null,
): AdminKpiItem[] {
  const open = cases.filter((entry) => !entry.resolved).length;
  const resolved = cases.length - open;
  const missing = cases.filter((entry) => !entry.hasClaimants || entry.missingClaimIds).length;

  return [
    {
      key: 'open',
      label: 'Open disputes',
      value: String(open),
      hint: 'Ownership disputes the server has not decided yet',
      tone: open > 0 ? 'attention' : 'neutral',
    },
    {
      key: 'resolved',
      label: 'Resolved',
      value: String(resolved),
      hint: 'Disputes carrying a recorded resolution',
    },
    {
      key: 'refunds',
      label: 'Refunds to reconcile',
      value: refundsToReconcile === null ? '—' : String(refundsToReconcile),
      hint:
        refundsToReconcile === null
          ? 'The refund queue has not been read successfully yet'
          : 'Claims locked in refunding with an unknown provider outcome',
    },
    {
      key: 'blocked',
      label: 'Missing claimant details',
      value: String(missing),
      hint: 'Cannot be awarded here: a claimant claim ID was not returned',
      tone: missing > 0 ? 'risk' : 'neutral',
    },
  ];
}
