// STEP 8 (GROUP H - item 7, Agent Hub) - THE DRAWN BOARD'S READ MODEL (PURE).
// =============================================================================
// The drawing (design/return4me-design-handoff/reference/jsx/AdminOps--agent-hub.tsx)
// paints ONE card holding a six-column table - Business / Phone / Rating / Total
// earned / Flags / Status - with a footer strip, beside a 300px `<aside>` for the
// selected hub. The live console rendered a STACK of expandable cards instead:
// no Rating column, no Flags column, no row selection, no panel. This module is
// the mapping between the row the dashboard already holds and the words those
// six cells may print, so the table and the panel beside it can be asserted in
// this repository's node-only vitest environment (`agentHubBoard.test.ts`).
//
// WHAT THIS MODULE IS ALLOWED TO DECIDE
//   Only labels. It never requests, sorts, filters or mutates, and it never
//   turns an absent value into a number: every "not recorded" case is a word.
//   The two rules it exists to keep honest:
//
//   1. MISSING IS NOT ZERO. `total_earned` is NULL when the server did not
//      report it, and a NULL prints "Not recorded" - never "KES 0.00", which
//      would be a money-shaped claim about a hub's earnings. A genuine 0 is
//      still reported as 0.
//
//   2. NO REVIEW IS NOT A FIVE-STAR REVIEW. `agents.rating` DEFAULTS to 5.00
//      with `rating_count` 0 (src/db/schema.ts:175-176), so the raw field of a
//      brand-new hub reads "5.0". Printing that would invent a reputation. A
//      count of 0 - or a count this build cannot read - is the drawn em-dash,
//      and a real average is only printed BESIDE a real review count
//      ("4.7 (38)"), exactly as the drawing prints it.
//
// The payout verdict is NOT re-derived here. `readPayoutIntegrityHubRow` in
// components/admin/payouts/payoutIntegrityPresentation.ts already maps the
// server's own launch-policy verdict, and the panel reads that module instead
// of growing a second opinion about whether a hub can be paid.
import { formatKesAmount } from '../dashboard/adminOverviewMetrics';

/** Loaded hub rows per page - the size the console's other row boards use. */
export const AGENT_HUB_PAGE_SIZE = 25;

/** The visible marker for a value the dashboard read did not carry. */
export const AGENT_HUB_NOT_RECORDED_TEXT = 'Not recorded';

/** The drawn table's marker for "no figure applies here" (an empty Flags cell). */
export const AGENT_HUB_EMPTY_CELL_TEXT = '\u2014';

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
}

/** A trimmed, non-empty string, or null. Numbers are never coerced to text. */
function optionalText(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

/**
 * A finite number read from a number OR a numeric string (the shape a Postgres
 * `numeric` column arrives in through this API). Anything else is null, so a
 * malformed value stays "not recorded" rather than becoming 0.
 */
function optionalNumber(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'string' && value.trim()) {
    const parsed = Number(value.trim());
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

/** A whole, non-negative count, or null. A count is not a fraction. */
function optionalCount(value: unknown): number | null {
  const parsed = optionalNumber(value);
  return parsed !== null && Number.isInteger(parsed) && parsed >= 0 ? parsed : null;
}

/** The hub name, or the explicit missing marker. Never blank. */
export function agentHubBusinessName(row: unknown): string {
  return optionalText(asRecord(row).business_name) ?? 'Hub name not recorded';
}

/** The contact phone, or the explicit missing marker. Never blank. */
export function agentHubPhone(row: unknown): string {
  return optionalText(asRecord(row).contact_phone) ?? AGENT_HUB_NOT_RECORDED_TEXT;
}

/** The reference the drawn panel leads with, or its missing marker. */
export function agentHubReference(row: unknown): string {
  return optionalText(asRecord(row).id) ?? 'Reference not recorded';
}

// -----------------------------------------------------------------------------
// RATING
// -----------------------------------------------------------------------------
export interface AgentHubRating {
  /** '4.7 (38)', or the em-dash marker when no review has been recorded. */
  text: string;
  /** The average to one decimal, or null when nothing usable was reported. */
  average: string | null;
  /** The review count, or null when the payload did not carry a usable count. */
  count: number | null;
  /** True only when BOTH a usable average and a real count produced `text`. */
  reported: boolean;
}

/**
 * The Rating cell. `rating_count` 0 means "no review yet", not "no data": both
 * print the em-dash, but neither prints the 5.00 default as if it were earned.
 */
export function agentHubRating(rating: unknown, ratingCount: unknown): AgentHubRating {
  const average = optionalNumber(rating);
  const count = optionalCount(ratingCount);
  const usableAverage =
    average !== null && average >= 0 && average <= 5 ? average.toFixed(1) : null;

  if (count === 0) {
    return { text: AGENT_HUB_EMPTY_CELL_TEXT, average: usableAverage, count: 0, reported: false };
  }
  if (usableAverage === null) {
    return { text: AGENT_HUB_EMPTY_CELL_TEXT, average: null, count, reported: false };
  }
  if (count === null) {
    // The average is real but the size behind it is not: print the average and
    // say the count is unavailable rather than implying a single review.
    return {
      text: `${usableAverage} (reviews not recorded)`,
      average: usableAverage,
      count: null,
      reported: false,
    };
  }
  return { text: `${usableAverage} (${count})`, average: usableAverage, count, reported: true };
}

/** The Rating cell, straight from a dashboard row. */
export function agentHubRatingOf(row: unknown): AgentHubRating {
  const record = asRecord(row);
  return agentHubRating(record.rating, record.rating_count);
}

// -----------------------------------------------------------------------------
// TOTAL EARNED
// -----------------------------------------------------------------------------
/**
 * The Total earned cell: the figure the server reported, or the word for a
 * figure it did not. A genuine 0 reads "KES 0.00"; an absent total never does.
 */
export function agentHubTotalEarned(row: unknown): { text: string; reported: boolean } {
  const readout = formatKesAmount(optionalNumber(asRecord(row).total_earned));
  return readout.reported ? readout : { text: AGENT_HUB_NOT_RECORDED_TEXT, reported: false };
}

// -----------------------------------------------------------------------------
// FLAGS
// -----------------------------------------------------------------------------
export interface AgentHubFlag {
  key: 'geocoding' | 'warnings';
  text: string;
  /** `warning` is action-required; `danger` stays reserved for refusals. */
  tone: 'warning' | 'danger';
}

/**
 * The Flags cell, in the drawn words. Only flags the BULK dashboard payload can
 * prove appear here:
 *   * `needs_manual_geocoding` -> `Needs geocoding` (an operational data-quality
 *     task, which is why it is the warning tone and not the danger tone this
 *     console reserves for suspensions and payout refusals);
 *   * `warning_count` -> `Warned 2x`.
 * The drawing's `Missing: ID photo` is NOT guessed at: the verification
 * photographs are deliberately absent from the bulk payload and are fetched per
 * hub on demand, so that gap is stated inside the hub's own details surface,
 * where the documents were actually read.
 */
export function agentHubFlags(row: unknown): AgentHubFlag[] {
  const record = asRecord(row);
  const flags: AgentHubFlag[] = [];
  if (record.needs_manual_geocoding === true) {
    flags.push({ key: 'geocoding', text: 'Needs geocoding', tone: 'warning' });
  }
  const warnings = optionalCount(record.warning_count);
  if (warnings !== null && warnings > 0) {
    flags.push({ key: 'warnings', text: `Warned ${warnings}\u00d7`, tone: 'danger' });
  }
  return flags;
}

/** The Flags cell as one line of text, or the drawn empty marker. */
export function agentHubFlagsText(row: unknown): string {
  const flags = agentHubFlags(row);
  return flags.length === 0
    ? AGENT_HUB_EMPTY_CELL_TEXT
    : flags.map((flag) => flag.text).join(' \u00b7 ');
}

// -----------------------------------------------------------------------------
// STATUS
// -----------------------------------------------------------------------------
/**
 * The status in the drawing's words. An unrecognised token is printed as words
 * rather than mapped onto the nearest known state: a status this console cannot
 * read must never be shown as `Active`.
 */
export function agentHubStatusLabel(status: unknown): string {
  if (status === 'pending') return 'Pending approval';
  if (status === 'active') return 'Active';
  if (status === 'suspended') return 'Suspended';
  const raw = optionalText(status);
  return raw ? raw.replaceAll('_', ' ') : 'Status not recorded';
}

/** The badge tone for a status. Unreadable is neutral, never green. */
export function agentHubStatusVariant(
  status: unknown,
): 'success' | 'pending' | 'danger' | 'neutral' {
  if (status === 'active') return 'success';
  if (status === 'pending') return 'pending';
  if (status === 'suspended') return 'danger';
  return 'neutral';
}

/**
 * The panel's decision line - what is (or is not) waiting on an administrator.
 * It states the state the row carries; it never prompts an action the row's own
 * status would refuse.
 */
export function agentHubDecisionNote(status: unknown): string {
  if (status === 'pending') return 'Awaiting a decision.';
  if (status === 'active') return 'Approved and active.';
  if (status === 'suspended') return 'Suspended \u2014 no decision is pending.';
  return 'No decision is recorded for this status.';
}

// -----------------------------------------------------------------------------
// PAGING - the drawn footer strip ("4 of 4 shown" + Previous / Next)
// -----------------------------------------------------------------------------
export interface AgentHubPage<T> {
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
export function paginateAgentHubRows<T>(
  rows: readonly T[],
  page: number,
  pageSize: number = AGENT_HUB_PAGE_SIZE,
): AgentHubPage<T> {
  const total = rows.length;
  const size = pageSize > 0 ? pageSize : AGENT_HUB_PAGE_SIZE;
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
 * The footer's row window. "Loaded" is deliberate: these are the hubs this
 * dashboard read returned, not every hub that exists - the payload carries no
 * server pagination for agents, so no total may be implied beyond what loaded.
 */
export function agentHubRowWindowText(shown: AgentHubPage<unknown>): string {
  if (shown.total === 0) return 'No loaded hubs to show';
  return `Showing ${shown.start}\u2013${shown.end} of ${shown.total} loaded hubs`;
}

/** A stable key: the hub id is normally present; the index keeps it unique. */
export function agentHubRowKey(row: unknown, index: number): string {
  return optionalText(asRecord(row).id) ?? `hub:${index}`;
}

/** The row control's accessible name - the reference AND the name it selects. */
export function agentHubOpenLabel(row: unknown): string {
  return `Open hub ${agentHubReference(row)}: ${agentHubBusinessName(row)}`;
}



