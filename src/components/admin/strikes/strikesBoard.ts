// STEP 15 (GROUP H - item 14, Payment Strikes) - THE DRAWN BOARD'S READ MODEL.
//
// The drawing (reference/jsx/AdminOps--payment-strikes.tsx) is ONE board: a
// four-tile KPI strip, a filter card (search + three chips + a `Period` select +
// an action), a SIX-column table with its footer strip, and a 300px aside for the
// selected person. The live console was a single card: a four-column table
// (`User Phone Number / Active Strikes Count / Status Limit / Action`) that put
// everything inside a per-row button, with no tiles, no filters, no selection and
// no panel.
//
// WHAT THIS FILE IS
//   The board's READ MODEL and nothing else: the row vocabulary, the chip and
//   period vocabularies, the search/chip/period predicates, the paging window,
//   the four tiles, the masked-phone presentation and the tri-valued selection.
//   Every function is pure and takes what it needs as an argument, so the whole
//   board can be reasoned about (and tested) without React, a fetch or a browser.
//
// WHAT IT DELIBERATELY DOES NOT DO
//   * It issues no request. The board's ONE read is
//     `GET /api/admin/payment-strikes` -> `db.getAllPaymentStrikes()`, which
//     returns the `claim_payment_strikes` row PLUS the derived
//     `active_strike_count`. The clear is `POST
//     /api/admin/payment-strikes/:phone/clear` and stays in `AdminView`.
//   * It never invents a total. That endpoint is an array with no pagination and
//     no `total`, so every count here counts the rows this read RETURNED and the
//     copy says so rather than implying the database figure.
//   * It never decides who is blocked. `strikeIsBlocked` asks the SAME
//     `active_strike_count` the claims gate asks (see `getActivePaymentStrikeCount`
//     in src/db/database.ts) against the SAME threshold constant, so the board can
//     never show a restriction the gate would not enforce - or hide one it would.
//
// TWO FIELD NAMES THE OLD TABLE GOT WRONG (corrected here, see STEP 15 notes)
//   The removed table read `strike.phone` and `strike.count`. The endpoint returns
//   neither: `getAllPaymentStrikes` spreads the database row, so the keys are
//   `phone_number` and `strike_count` (plus `active_strike_count`). Against real
//   data the old cells were `undefined`, the phone was the React key, and the
//   threshold ladder `undefined >= 3` was always false - every row rendered
//   "undefined Strike(s)" inside a `Clear` pill. And even with the right key,
//   `strike_count` is the RAW aggregate the database's own comment marks as
//   "NOT the restriction gate"; the gate reads `active_strike_count`. This model
//   reads the fields the payload actually carries, and states the restriction from
//   the count the gate enforces.
import type { AdminKpiItem } from '../shared/AdminKpiStrip';

/**
 * The `>= 3` threshold at which a customer is restricted from filing claims.
 *
 * MIRRORED from `PAYMENT_STRIKE_RESTRICTION_THRESHOLD`
 * (src/config/paymentStrikePolicy.ts:27) rather than imported: that module
 * re-exports `toE164Kenyan` from `services/auth.ts`, which is server-only code the
 * client bundle must not pull in. The mirror cannot drift silently -
 * `strikesBoard.test.ts` asserts this equals the policy constant, so a policy
 * change fails a test instead of leaving the board with a stale limit.
 */
export const STRIKE_LIMIT = 3;

/**
 * How long each strike stays active, MIRRORED from
 * `PAYMENT_STRIKE_ACTIVE_WINDOW_MS` (src/config/paymentStrikePolicy.ts:24) for the
 * same bundle reason. The board only PRINTS this; the server owns the expiry.
 */
export const STRIKE_ACTIVE_WINDOW_DAYS = 5;

/** A missing figure prints an em dash, never a zero and never an empty cell. */
export const STRIKE_EMPTY_VALUE = '\u2014';

/**
 * The admin strike record, as `GET /api/admin/payment-strikes` serves it.
 *
 * Typed by the fields this board reads, not by the whole row: the endpoint
 * serializes the complete `claim_payment_strikes` row (phone_number,
 * strike_count, last_strike_at, is_cleared_by_admin, legacy_strike_count,
 * legacy_last_strike_at, legacy_cleared_at) plus `active_strike_count`. A board
 * that spread that row into a cell would print columns the drawing never asked
 * for - and would show the legacy snapshot columns as if they were live figures.
 */
export interface AdminPaymentStrikeRow {
  /** `claim_payment_strikes.phone_number` - the table's own key, in E.164. */
  phone_number: string;
  /** Raw aggregate counter (historical; NOT the restriction gate). */
  strike_count?: number | string | null;
  /** THE authoritative count - what `getActivePaymentStrikeCount` returns. */
  active_strike_count?: number | string | null;
  last_strike_at?: string | Date | null;
  is_cleared_by_admin?: boolean | null;
  legacy_strike_count?: number | string | null;
  legacy_last_strike_at?: string | Date | null;
}

/** The drawn chips, in drawing order (`All` is the default). */
export type StrikeChipKey = 'all' | 'blocked' | 'near-limit';

export const STRIKE_CHIPS: readonly { key: StrikeChipKey; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'blocked', label: 'Blocked from claims' },
  { key: 'near-limit', label: '1 away from limit' },
];

/**
 * The drawn `Period` select.
 *
 * Unlike the categories board (whose table has no timestamp column), this table
 * DOES have one - `claim_payment_strikes.last_strike_at` - so the drawn window
 * survives here. `Today` and `This year` are not offered: a strike is active for
 * five days, so neither window can select anything the two kept options do not.
 */
export type StrikePeriodKey = 'all' | '7d' | '30d';

export const STRIKE_PERIODS: readonly { key: StrikePeriodKey; label: string }[] = [
  { key: 'all', label: 'All time' },
  { key: '7d', label: 'Last 7 days' },
  { key: '30d', label: 'Last 30 days' },
];

/** Rows per page for the LOCAL window over the rows this read returned. */
export const STRIKE_PAGE_SIZE = 10;

/**
 * The card's scope statement. Two control classes meet on this card: the search,
 * the chips and the period narrow rows already in hand, while `Refresh` asks the
 * server again.
 */
export const STRIKE_FILTER_SCOPE_NOTE =
  'Search, chips, period and paging narrow the strike records this read returned. Only Refresh asks the server again.';

/**
 * The drawn sub-line, kept as the section's scope sentence because the console's
 * own title band already carries the heading (a second `<h1>` would violate the
 * one-page-level-heading rule the console is tested for).
 */
export const STRIKE_SCOPE_NOTE =
  'People who started a payment and did not finish it within the 24-hour claim window. When active strikes reach the limit, new claims are blocked until an administrator clears them.';

// -----------------------------------------------------------------------------
// FIGURES (every one of them the server's own)
// -----------------------------------------------------------------------------
/** A numeric column, or null when the payload did not carry one. */
export function strikeAmount(value: number | string | null | undefined): number | null {
  if (value === null || value === undefined || value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

/** THE count the restriction gate enforces. */
export function strikeActiveCount(row: AdminPaymentStrikeRow): number | null {
  return strikeAmount(row.active_strike_count);
}

/** The raw aggregate counter - reported, never used to decide a restriction. */
export function strikeRawCount(row: AdminPaymentStrikeRow): number | null {
  return strikeAmount(row.strike_count);
}

/** The drawn `Blocked from claims` state, from the count the gate reads. */
export function strikeIsBlocked(row: AdminPaymentStrikeRow): boolean {
  const active = strikeActiveCount(row);
  return active !== null && active >= STRIKE_LIMIT;
}

/** One more strike would block this person (`2 of 3`). */
export function strikeIsOneAway(row: AdminPaymentStrikeRow): boolean {
  const active = strikeActiveCount(row);
  return active !== null && active === STRIKE_LIMIT - 1;
}

/** Four states: a row the payload never counted is `unknown`, not `clear`. */
export type StrikeState = 'blocked' | 'near-limit' | 'clear' | 'unknown';

export function strikeState(row: AdminPaymentStrikeRow): StrikeState {
  if (strikeActiveCount(row) === null) return 'unknown';
  if (strikeIsBlocked(row)) return 'blocked';
  if (strikeIsOneAway(row)) return 'near-limit';
  return 'clear';
}

/**
 * The pill's words. The drawn vocabulary (`Blocked from claims`, `1 away from
 * limit`) replaces the old `Blocked from claims` / `Warning active` / `Clear`
 * ladder; the THRESHOLDS are the server's and did not move. `Not counted` exists
 * because an uncounted row is not a cleared one.
 */
export const STRIKE_STATE_LABELS: Record<StrikeState, string> = {
  blocked: 'Blocked from claims',
  'near-limit': '1 away from limit',
  clear: 'Clear',
  unknown: 'Not counted',
};

export function strikeStateLabel(row: AdminPaymentStrikeRow): string {
  return STRIKE_STATE_LABELS[strikeState(row)];
}

// -----------------------------------------------------------------------------
// THE PHONE (masked in the table, whole in the panel)
// -----------------------------------------------------------------------------
/** The digits alone, whatever punctuation the row was stored with. */
export function strikePhoneDigits(row: AdminPaymentStrikeRow): string {
  return String(row.phone_number ?? '').replace(/\D/g, '');
}

/**
 * The drawn phone cell (`0733 ••• 551`).
 *
 * The Kenyan national form is derived from the E.164 number the strike table keys
 * on (`+254733123551` -> `0733123551`), so the four visible leading digits belong
 * to the CUSTOMER rather than to the country code: `+254 ••• 551` would hide the
 * only digits that distinguish two different people.
 *
 * A mask is presentation, not protection: the admin has to be able to tell two
 * people apart and to confirm the right record before clearing it, so the WHOLE
 * number is on the panel and in the console's confirmation message - which is
 * where the old table printed it too.
 */
export function strikeMaskedPhone(row: AdminPaymentStrikeRow): string {
  const digits = strikePhoneDigits(row);
  if (digits === '') return 'Phone not recorded';
  const national = digits.length === 12 && digits.startsWith('254') ? `0${digits.slice(3)}` : digits;
  if (national.length < 8) return national;
  return `${national.slice(0, 4)} \u2022\u2022\u2022 ${national.slice(-3)}`;
}

/** The stored value as the server holds it (the panel's id line). */
export function strikeFullPhone(row: AdminPaymentStrikeRow): string {
  const stored = String(row.phone_number ?? '').trim();
  return stored === '' ? STRIKE_EMPTY_VALUE : stored;
}

// -----------------------------------------------------------------------------
// TIME (UTC, so the printed day cannot depend on the reader's zone)
// -----------------------------------------------------------------------------
const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
] as const;

function parseStamp(stamp: string | Date | null | undefined): Date | null {
  if (!stamp) return null;
  const parsed = stamp instanceof Date ? stamp : new Date(stamp);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/** `4 Dec` - the drawn `Last strike` cell. */
export function strikeDayText(row: AdminPaymentStrikeRow): string {
  const parsed = parseStamp(row.last_strike_at);
  if (parsed === null) return STRIKE_EMPTY_VALUE;
  return `${parsed.getUTCDate()} ${MONTHS[parsed.getUTCMonth()]}`;
}

/** `4 Dec 2026, 09:20 UTC` - the panel's precise pair. */
export function strikeTimestampText(row: AdminPaymentStrikeRow): string {
  const parsed = parseStamp(row.last_strike_at);
  if (parsed === null) return 'Not recorded';
  const hh = String(parsed.getUTCHours()).padStart(2, '0');
  const mm = String(parsed.getUTCMinutes()).padStart(2, '0');
  return `${parsed.getUTCDate()} ${MONTHS[parsed.getUTCMonth()]} ${parsed.getUTCFullYear()}, ${hh}:${mm} UTC`;
}

/**
 * Whether a row is inside the selected period.
 *
 * A row whose `last_strike_at` was never recorded is kept in EVERY period: the
 * board exists to surface restrictions, and silently dropping a row because its
 * timestamp is missing would hide a person the gate may still be blocking. The
 * `Last strike` cell already prints an em dash for such a row.
 */
export function strikeWithinPeriod(
  row: AdminPaymentStrikeRow,
  period: StrikePeriodKey,
  now: Date = new Date(),
): boolean {
  if (period === 'all') return true;
  const parsed = parseStamp(row.last_strike_at);
  if (parsed === null) return true;
  const days = period === '7d' ? 7 : 30;
  const windowMs = days * 24 * 60 * 60 * 1000;
  return parsed.getTime() + windowMs > now.getTime();
}

// -----------------------------------------------------------------------------
// THE CARD'S FILTERS
// -----------------------------------------------------------------------------
export interface StrikeCardFilters {
  search: string;
  chip: StrikeChipKey;
  period: StrikePeriodKey;
}

export const STRIKE_EMPTY_FILTERS: StrikeCardFilters = { search: '', chip: 'all', period: 'all' };

/** Everything the search field looks at: the masked cell and the whole number. */
export function strikeRowSearchText(row: AdminPaymentStrikeRow): string {
  return [strikeMaskedPhone(row), strikeFullPhone(row), strikePhoneDigits(row)]
    .join(' ')
    .toLowerCase();
}

/**
 * The chips, the period and the search, applied to the rows in hand.
 *
 * The chips are not a new request: `Blocked from claims` and `1 away from limit`
 * are the same `active_strike_count` comparison the pill and the server's gate
 * make. Nothing here hides a row from the server's answer - the footer says how
 * many of the returned rows are on screen.
 */
export function filterStrikeRows(
  rows: readonly AdminPaymentStrikeRow[],
  filters: StrikeCardFilters,
  now: Date = new Date(),
): AdminPaymentStrikeRow[] {
  const search = filters.search.trim().toLowerCase();
  const digitsSearch = search.replace(/\D/g, '');
  return rows.filter((row) => {
    if (!strikeWithinPeriod(row, filters.period, now)) return false;
    if (filters.chip === 'blocked' && !strikeIsBlocked(row)) return false;
    if (filters.chip === 'near-limit' && !strikeIsOneAway(row)) return false;
    if (search !== '') {
      // A typed number is matched against the DIGITS, so `0733` finds a row whose
      // stored form is `+254733123551` - the mask would never contain it.
      const text = strikeRowSearchText(row);
      const matches =
        text.includes(search) ||
        (digitsSearch !== '' && strikePhoneDigits(row).includes(digitsSearch));
      if (!matches) return false;
    }
    return true;
  });
}

export function strikeHasActiveFilters(filters: StrikeCardFilters): boolean {
  return filters.search.trim() !== '' || filters.chip !== 'all' || filters.period !== 'all';
}

// -----------------------------------------------------------------------------
// PAGING (a local window over the rows this read returned)
// -----------------------------------------------------------------------------
export interface StrikePage {
  rows: AdminPaymentStrikeRow[];
  page: number;
  pageCount: number;
  pageSize: number;
  total: number;
  start: number;
  end: number;
}

export function paginateStrikeRows(
  rows: readonly AdminPaymentStrikeRow[],
  page: number,
  pageSize: number = STRIKE_PAGE_SIZE,
): StrikePage {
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

/**
 * The drawn footer strip's sentence. The endpoint has no pagination, so the text
 * says the window is over `this read` rather than implying a database page.
 */
export function strikeRowWindowText(page: StrikePage): string {
  if (page.total === 0) return 'No rows to show';
  return `${page.start}\u2013${page.end} of ${page.total} rows this read returned`;
}

// -----------------------------------------------------------------------------
// THE KPI STRIP
// -----------------------------------------------------------------------------
/**
 * The drawn four tiles, from the rows this read RETURNED.
 *
 * Three of them need saying:
 *   * `WITH STRIKES` / `BLOCKED FROM CLAIMS` count loaded rows, because the
 *     endpoint returns an array with no total. The hints say so.
 *   * `STRIKE LIMIT` is NOT a count at all - it is the configured threshold the
 *     server enforces, so the tile states the constant rather than counting rows.
 *   * the drawn `CLEARED, 30 DAYS` cannot be computed: the aggregate row carries
 *     `is_cleared_by_admin` but the only per-clear timestamp
 *     (`legacy_cleared_at`) records LEGACY clears, and a fully cleared phone is
 *     filtered out of this read entirely (`strike_count > 0 || active > 0`). The
 *     tile therefore reports the rows the server marked CLEARED in this read, and
 *     says which figure it is instead of inventing a 30-day window.
 */
export function strikeTiles(rows: readonly AdminPaymentStrikeRow[]): AdminKpiItem[] {
  const blocked = rows.filter((row) => strikeIsBlocked(row)).length;
  const cleared = rows.filter((row) => row.is_cleared_by_admin === true).length;
  return [
    {
      key: 'with-strikes',
      label: 'With strikes',
      value: String(rows.length),
      hint: 'in this read',
    },
    {
      key: 'blocked',
      label: 'Blocked from claims',
      value: String(blocked),
      hint: blocked === 0 ? 'nobody is restricted' : `at ${STRIKE_LIMIT} active strikes`,
      tone: blocked > 0 ? 'risk' : 'neutral',
    },
    {
      key: 'limit',
      label: 'Strike limit',
      value: String(STRIKE_LIMIT),
      hint: 'active strikes block new claims',
    },
    {
      key: 'cleared',
      label: 'Cleared by admin',
      value: String(cleared),
      hint: cleared === 0 ? 'none marked cleared' : 'marked cleared in this read',
      tone: cleared > 0 ? 'attention' : 'neutral',
    },
  ];
}

// -----------------------------------------------------------------------------
// SELECTION (tri-valued, so "nobody chose yet" is not "the operator closed it")
// -----------------------------------------------------------------------------
export function strikeRowKey(row: AdminPaymentStrikeRow): string {
  return `strike:${String(row.phone_number ?? '')}`;
}

export interface StrikeSelection {
  id: string | null;
  row: AdminPaymentStrikeRow | null;
}

/**
 *   `undefined` - nobody has chosen: the FIRST row of the page is open, which is
 *                 the drawn board's state (its panel is filled on first paint).
 *   `null`      - the operator closed the panel: nothing is open (dashed panel).
 *   a key       - that row. If paging or a filter moved it away, the first row of
 *                 the new page opens instead of leaving the panel empty for a row
 *                 that is no longer on screen.
 */
export function selectStrikeRow(
  rows: readonly AdminPaymentStrikeRow[],
  chosen: string | null | undefined,
): StrikeSelection {
  if (rows.length === 0) return { id: null, row: null };
  if (chosen === null) return { id: null, row: null };
  const found = chosen === undefined ? rows[0] : rows.find((row) => strikeRowKey(row) === chosen) ?? rows[0];
  return { id: strikeRowKey(found), row: found };
}

// -----------------------------------------------------------------------------
// THE PANEL'S STATEMENTS
// -----------------------------------------------------------------------------
/**
 * The drawn banner beside the panel's field list:
 * `Cannot start new claims until strikes are cleared.`
 *
 * It is derived from the count the gate reads, so it appears exactly when it is
 * true, and a person one strike away gets the sentence that says so instead.
 */
export function strikeConsequenceNote(row: AdminPaymentStrikeRow): string | null {
  const state = strikeState(row);
  if (state === 'blocked') return 'Cannot start new claims until strikes are cleared.';
  if (state === 'near-limit') return 'One more strike blocks new claims until an administrator clears them.';
  return null;
}

export function strikeClearedLabel(row: AdminPaymentStrikeRow): string {
  if (row.is_cleared_by_admin === true) return 'Yes';
  if (row.is_cleared_by_admin === false) return 'No';
  return 'Not recorded';
}

/**
 * Why the panel's `RECORD` block is not a `HISTORY` block.
 *
 * The individual strike rows (`claim_payment_strike_records`) carry a real
 * timeline, but NO admin endpoint returns them - `getAllPaymentStrikes` reads the
 * aggregate table only. A timeline synthesised from `last_strike_at` would be an
 * invented audit trail (the refusal every panel in this group made), so the panel
 * prints what the row carries and says there is no history endpoint.
 */
export const STRIKE_NO_HISTORY_NOTE =
  'No strike-history endpoint exists, so this is what the record carries. Active strikes expire 5 days after they are recorded; the console never counts them itself.';




