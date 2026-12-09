// STEP 13 (GROUP H - item 12, Notification Outbox) - THE DRAWN BOARD'S READ MODEL (PURE).
// =============================================================================
// The drawing (design/return4me-design-handoff/reference/jsx/AdminOps--outbox.tsx)
// paints:
//
//   * a four-tile KPI strip - FAILED, 7 DAYS / RE-SENT / SENT, 24H / WINDOW;
//   * a filter card - search, three chips, three selects, `Period`, `Export CSV`;
//   * ONE card holding a six-column table - Recorded at / Event type /
//     Recipient (masked) / Channel / Attempts / Status - with a footer strip that
//     states the row window and carries Previous / Next;
//   * a 300px `<aside>` for the selected row - its id, the recorded time as its
//     title, a status pill, six field pairs, the provider-error note, `HISTORY`
//     and `Re-send`.
//
// The live section rendered a four-line context strip, four labelled selects and a
// SEVEN-column table with a `Retry` button inside every eligible row, its pager
// below the card, and no selection and no panel.
//
// WHAT THIS MODULE IS ALLOWED TO DECIDE
//   Only labels and client-side narrowing. It never requests, never sends and
//   never mutates: the rows are the ones the panel's ONE bounded read already
//   returned, and the panel beside the table reads the same row the table printed.
//   Every rule below exists because a cell here could otherwise state a fact the
//   server never sent:
//
//   1. THE READ HAS NO TOTALS AND NO DELIVERED ROWS. `GET /api/admin/notifications`
//      answers `{ notifications, retryableEventTypes }` for the four FAILURE
//      statuses only, capped at 200 rows (src/server.ts:6231-6289). So a tile may
//      only count the rows this read returned, and a `sent in 24h` figure cannot be
//      counted here at all - a delivered row is never in this window.
//
//   2. MISSING IS NOT EMPTY, AND MISSING IS NOT ZERO. A value the payload did not
//      carry prints the console's existing words (`Not recorded`), never a blank
//      cell and never "0 attempts".
//
//   3. AN AGE IS ONLY PRINTED WHEN THERE IS ONE. The old table wrote
//      `${row.ageLabel} ago` unconditionally, and the mapper's own no-timestamp
//      value is the literal `unknown` - so a row without a readable timestamp read
//      "unknown ago". `outboxAgeLabel` returns null there and the cell prints the
//      recorded-at label alone.
//
//   4. THE CHIPS AND THE RE-SEND CONTROL ARE ONE PREDICATE. Retryability is the
//      SERVER's verdict (`row.retryable` AND the stored status), mirrored once in
//      `retryEligibility`; the chips narrow by that same function, so a chip can
//      never select a set the control or the board disagrees with.
//
//   5. THE SEARCH AND THE PERIOD ARE NOT SERVER FILTERS. The route validates
//      `status`, `eventType` and `channel` and nothing else, so free text and the
//      dated window narrow the LOADED rows only, and the panel says so in words.
import type { AdminKpiItem } from '../shared/AdminKpiStrip';
import { NOTIFICATION_OUTBOX_SERVER_LIMIT } from '../../../config/notificationOutbox';
import type { AdminNotificationRow } from '../../../services/adminNotificationsApi';
import {
  NOT_RECORDED_TEXT,
  describeAttempts,
  describeNotificationChannel,
  describeNotificationEventType,
  describeNotificationProvider,
  describeNotificationStatus,
  describeRetryClass,
  retryEligibility,
  type NotificationStatusTone,
} from './notificationOutboxPresentation';

/** The visible marker for a value the payload did not carry. */
export const OUTBOX_NOT_RECORDED_TEXT = NOT_RECORDED_TEXT;

/** What the panel prints where the row recorded no provider error text. */
export const OUTBOX_NO_ERROR_TEXT = 'No error text was recorded.';

/** The notice that must sit beside the counted tile figures (rule 1). */
export const OUTBOX_LOADED_ROWS_NOTE =
  'Counted from the failure rows this read returned; the endpoint reports no totals.';

/** The sentence stating what the card's own controls do and do not ask. */
export const OUTBOX_FILTER_SCOPE_NOTE =
  'Search, chips and period narrow the rows this read returned. Status, event type and channel ask the server again.';

// -----------------------------------------------------------------------------
// THE ROW'S OWN FIELDS
// -----------------------------------------------------------------------------
/** The row's recorded-at label, or the explicit missing marker. Never blank. */
export function outboxRecordedAt(row: AdminNotificationRow): string {
  const label = row.createdAtLabel.trim();
  return label ? label : OUTBOX_NOT_RECORDED_TEXT;
}

/**
 * How long ago the row was recorded, as a phrase, or null when the payload
 * carried no readable timestamp (rule 3 in the header).
 */
export function outboxAgeLabel(row: AdminNotificationRow): string | null {
  const age = row.ageLabel.trim();
  if (!age || age === 'unknown') return null;
  return `${age} ago`;
}

/** The event type, as the raw code the server sent. Never prettified into prose. */
export function outboxEventType(row: AdminNotificationRow): string {
  return describeNotificationEventType(row.eventType);
}

/** The channel, in the schema's own vocabulary. */
export function outboxChannel(row: AdminNotificationRow): string {
  return describeNotificationChannel(row.channel);
}

/** The MASKED recipient reference. The row type holds no other form of it. */
export function outboxRecipient(row: AdminNotificationRow): string {
  return row.recipientReference && row.recipientReference.trim()
    ? row.recipientReference.trim()
    : OUTBOX_NOT_RECORDED_TEXT;
}

/** The recorded attempt history, or the words saying it was not recorded. */
export function outboxAttempts(row: AdminNotificationRow): string {
  return describeAttempts(row);
}

/** The stored status's visible label - the text that carries the meaning. */
export function outboxStatusLabel(row: AdminNotificationRow): string {
  return describeNotificationStatus(row.status).label;
}

/** The stored status's tone, for the badge that reinforces (never carries) it. */
export function outboxStatusTone(row: AdminNotificationRow): NotificationStatusTone {
  return describeNotificationStatus(row.status).tone;
}

/** The one sentence saying what the stored status MEANS for an operator. */
export function outboxStatusMeaning(row: AdminNotificationRow): string {
  return describeNotificationStatus(row.status).meaning;
}

/** The provider error text, or the words saying none was recorded. */
export function outboxErrorNote(row: AdminNotificationRow): string {
  return row.lastError && row.lastError.trim() ? row.lastError.trim() : OUTBOX_NO_ERROR_TEXT;
}

/** The id the retry endpoint addresses, or null when the row carries none. */
export function outboxRowId(row: AdminNotificationRow): string | null {
  return row.id && row.id.trim() ? row.id.trim() : null;
}

/**
 * The panel's id line. The drawing prints `MSG-88101`; the live console prints the
 * server's own row id, and says so when the payload carried none (a row without an
 * id cannot be re-sent, so this is also the fact behind the refused action).
 */
export function outboxIdLabel(row: AdminNotificationRow): string {
  return outboxRowId(row) ?? 'Notification id not recorded';
}

/** True when the server would accept a re-send for this row, as it stands. */
export function outboxCanResend(row: AdminNotificationRow): boolean {
  return retryEligibility(row).allowed;
}

/** Why this row cannot be re-sent, in the server-mirrored words. */
export function outboxResendRefusal(row: AdminNotificationRow): string {
  return retryEligibility(row).reason;
}

// -----------------------------------------------------------------------------
// THE ASIDE'S `RECORD` BLOCK (the drawing's HISTORY has no endpoint)
// -----------------------------------------------------------------------------
export interface OutboxRecordLine {
  key: string;
  label: string;
  value: string;
}

/**
 * What the row does carry, in the drawn panel's own order. `HISTORY` is not among
 * these: no endpoint returns a notification's timeline, and a timeline assembled
 * from these fields would be an invented audit trail.
 */
export function outboxRecordLines(row: AdminNotificationRow): OutboxRecordLine[] {
  const text = (value: string): string => (value.trim() ? value.trim() : OUTBOX_NOT_RECORDED_TEXT);
  return [
    { key: 'provider', label: 'Provider', value: describeNotificationProvider(row.provider) },
    { key: 'retry-class', label: 'Rebuild', value: describeRetryClass(row.retryClass) },
    { key: 'business-reference', label: 'Business reference', value: text(row.businessReference ?? '') },
    { key: 'next-attempt', label: 'Next automatic attempt', value: text(row.nextAttemptAtLabel) },
    { key: 'sent-at', label: 'Sent at', value: text(row.sentAtLabel) },
    { key: 'updated-at', label: 'Last updated', value: text(row.updatedAtLabel) },
  ];
}

// -----------------------------------------------------------------------------
// THE DRAWN CHIP ROW
// -----------------------------------------------------------------------------
/**
 * The three chips this board prints. The drawing's `Failed` names the whole board
 * (every row here is a failure) and its `Bounced` names no state this schema has,
 * so the chips select the operator's real question instead: can this be re-sent,
 * or does a person have to decide? Both are answered by `retryEligibility`, the
 * same predicate the re-send control uses (rule 4 in the header).
 */
export type OutboxQuickFilter = 'all' | 'can-resend' | 'needs-a-person';

export const OUTBOX_QUICK_FILTERS: readonly { key: OutboxQuickFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'can-resend', label: 'Can re-send' },
  { key: 'needs-a-person', label: 'Needs a person' },
];

/**
 * True when the row is in the state a chip selects. Pure and total: an
 * unrecognised chip value matches everything, exactly as `All` does, so a stale
 * chip can never hide every row.
 */
export function outboxMatchesQuick(row: AdminNotificationRow, quick: OutboxQuickFilter): boolean {
  switch (quick) {
    case 'can-resend':
      return outboxCanResend(row);
    case 'needs-a-person':
      return !outboxCanResend(row);
    default:
      return true;
  }
}

// -----------------------------------------------------------------------------
// THE DRAWN PERIOD SELECT (over `createdAt`, the only timestamp these rows carry)
// -----------------------------------------------------------------------------
export type OutboxPeriod = 'all' | '30d' | '7d' | 'today' | 'year';

/** The drawing's four periods, plus the honest "no period" default. */
export const OUTBOX_PERIODS: readonly { key: OutboxPeriod; label: string }[] = [
  { key: 'all', label: 'All recorded dates' },
  { key: '30d', label: 'Last 30 days' },
  { key: '7d', label: 'Last 7 days' },
  { key: 'today', label: 'Today' },
  { key: 'year', label: 'This year' },
];

const DAY_MS = 24 * 60 * 60 * 1000;

/** The row's recorded time as epoch milliseconds, or null when it is not a date. */
export function outboxRecordedAtMs(row: AdminNotificationRow): number | null {
  const value = row.createdAt;
  if (typeof value !== 'string' || !value.trim()) return null;
  const at = new Date(value).getTime();
  return Number.isNaN(at) ? null : at;
}

/**
 * True when the row's recorded time falls inside the selected period.
 *
 * A row whose timestamp this read does not carry matches NO bounded period: it
 * cannot be shown to be inside a window, and including it would make `Today` mean
 * "today, or whenever". `now` is injected so the rule never depends on the
 * machine's clock at render time.
 */
export function outboxMatchesPeriod(
  row: AdminNotificationRow,
  period: OutboxPeriod,
  now: number = Date.now(),
): boolean {
  if (period === 'all') return true;
  const at = outboxRecordedAtMs(row);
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
 * The drawn search field, over the fields this board and its panel print: the
 * masked recipient, the event type, the business reference, the provider error,
 * the provider, the status and the row id. Case-insensitive; an empty query
 * matches everything.
 */
export function outboxMatchesSearch(row: AdminNotificationRow, search: string): boolean {
  const query = search.toLowerCase().trim();
  if (!query) return true;
  const haystack = [
    row.id,
    row.eventType,
    row.recipientReference,
    row.businessReference,
    row.lastError,
    row.provider,
    row.status,
  ];
  return haystack.some(
    (value) => typeof value === 'string' && value.toLowerCase().includes(query),
  );
}

// -----------------------------------------------------------------------------
// THE CARD'S CONTROLS, AS ONE PURE FUNCTION
// -----------------------------------------------------------------------------
export interface OutboxFilters {
  search: string;
  quick: OutboxQuickFilter;
  period: OutboxPeriod;
}

/** The rows this card's three CLIENT-side controls select, in the caller's order. */
export function filterOutboxRows(
  rows: readonly AdminNotificationRow[],
  filters: OutboxFilters,
  now: number = Date.now(),
): AdminNotificationRow[] {
  return rows.filter(
    (row) =>
      outboxMatchesSearch(row, filters.search) &&
      outboxMatchesQuick(row, filters.quick) &&
      outboxMatchesPeriod(row, filters.period, now),
  );
}

/** True when any client-side control on the drawn card would narrow the rows. */
export function outboxHasActiveFilters(filters: OutboxFilters): boolean {
  return filters.search.trim() !== '' || filters.quick !== 'all' || filters.period !== 'all';
}

// -----------------------------------------------------------------------------
// THE DRAWN KPI STRIP
// -----------------------------------------------------------------------------
export interface OutboxSummary {
  /** Failure rows this read returned, before any client-side narrowing. */
  loaded: number;
  /** Of those, rows recorded inside the drawn 7-day window. */
  failedLast7Days: number;
  /** Of those, rows that already carry a recorded retry attempt. */
  resent: number;
  /** Of those, rows the server would re-send as they stand. */
  retryableNow: number;
  /** Of those, rows whose delivery outcome the provider did not make readable. */
  unknownOutcome: number;
  /** Of those, rows the provider failed permanently. */
  permanentFailure: number;
}

/**
 * Counts the rows it is given. Nothing is requested and nothing is inferred: a
 * figure here is always a count of rows the board below can actually show.
 */
export function summarizeOutbox(
  rows: readonly AdminNotificationRow[],
  now: number = Date.now(),
): OutboxSummary {
  const summary: OutboxSummary = {
    loaded: rows.length,
    failedLast7Days: 0,
    resent: 0,
    retryableNow: 0,
    unknownOutcome: 0,
    permanentFailure: 0,
  };
  for (const row of rows) {
    if (outboxMatchesPeriod(row, '7d', now)) summary.failedLast7Days += 1;
    if (row.retryAttemptCount !== null && row.retryAttemptCount > 0) summary.resent += 1;
    if (outboxCanResend(row)) summary.retryableNow += 1;
    if (row.status === 'unknown') summary.unknownOutcome += 1;
    if (row.status === 'permanent_failure') summary.permanentFailure += 1;
  }
  return summary;
}

/**
 * The four drawn tiles, in the drawing's order.
 *
 * The third drawn tile (`SENT, 24H`) cannot exist on this board - the read returns
 * failure rows only - so its slot states the server's own read window instead, and
 * the fourth keeps the drawing's `WINDOW` meaning. `risk` marks the failure count,
 * the figure that brings an operator here; `attention` the rows the server would
 * re-send as they stand.
 */
export function outboxTiles(summary: OutboxSummary): AdminKpiItem[] {
  const loaded = `${summary.loaded} row${summary.loaded === 1 ? '' : 's'} in this read`;
  return [
    {
      key: 'failed-7d',
      label: 'Failed, 7 days',
      value: String(summary.failedLast7Days),
      tone: 'risk',
      hint: OUTBOX_LOADED_ROWS_NOTE,
    },
    {
      key: 'resent',
      label: 'Re-sent',
      value: String(summary.resent),
      hint: 'Records here that already carry a retry attempt',
    },
    {
      key: 'retryable',
      label: 'Retryable now',
      value: String(summary.retryableNow),
      tone: 'attention',
      hint: 'The server would re-send these as they stand',
    },
    {
      key: 'window',
      label: 'Read window',
      value: `Newest ${NOTIFICATION_OUTBOX_SERVER_LIMIT} max`,
      hint: `${loaded}; the endpoint reports no totals`,
    },
  ];
}

// -----------------------------------------------------------------------------
// PAGING - the drawn footer strip
// -----------------------------------------------------------------------------
/**
 * The footer's row window, over the rows the card's own controls selected.
 * Nothing larger may be implied: the endpoint has no offset, no cursor and no
 * total, so this is a window over ONE bounded read.
 */
export function outboxRowWindowText(page: {
  firstIndex: number | null;
  lastIndex: number | null;
  total: number;
  page: number;
  pageCount: number;
}): string {
  if (page.total === 0) return 'No notifications to show';
  return `${page.firstIndex ?? 0}\u2013${page.lastIndex ?? 0} of ${page.total} rows this read returned \u00b7 page ${page.page} of ${page.pageCount}`;
}

// -----------------------------------------------------------------------------
// SELECTION - the drawn panel is open on a row, and can be closed
// -----------------------------------------------------------------------------
/**
 * Which row the panel describes. Tri-valued, exactly like the Agent Hub, Found
 * Items, Stranded, Lost Reports and Manual Review boards:
 *
 *   * `undefined` - nobody has chosen yet, so the FIRST row of the page on screen
 *     opens (the artboard's own state);
 *   * a row id - that row, when it is on the page;
 *   * `null` - the operator closed the panel, and it stays closed.
 *
 * The fallback is page-local ON PURPOSE: with 25 rows a page, a pick from page 2
 * would otherwise leave the panel describing a row absent from the table.
 */
export interface OutboxSelection {
  /** The selected row, or null when the panel is closed / there are no rows. */
  row: AdminNotificationRow | null;
  /** Its stable id, or null. */
  id: string | null;
}

export function selectOutboxRow(
  pageRows: readonly AdminNotificationRow[],
  choice: string | null | undefined,
): OutboxSelection {
  if (choice === null) return { row: null, id: null };
  const first = pageRows.length > 0 ? pageRows[0] : null;
  const wanted =
    typeof choice === 'string'
      ? pageRows.find((row) => outboxRowId(row) === choice) ?? first
      : first;
  return { row: wanted, id: wanted ? outboxRowId(wanted) : null };
}

/** A stable key: the row id is normally present; the index keeps it unique. */
export function outboxRowKey(row: AdminNotificationRow, index: number): string {
  return outboxRowId(row) ?? `outbox:${index}`;
}

/** The row control's accessible name - the recorded time AND the event type. */
export function outboxOpenLabel(row: AdminNotificationRow): string {
  return `Open notification ${outboxIdLabel(row)}: ${outboxEventType(row)} recorded ${outboxRecordedAt(row)}`;
}
