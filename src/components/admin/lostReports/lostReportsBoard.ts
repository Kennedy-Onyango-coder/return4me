// STEP 11 (GROUP H - item 10, Lost Reports) - THE DRAWN BOARD'S READ MODEL (PURE).
// =============================================================================
// The drawing (design/return4me-design-handoff/reference/jsx/AdminOps--lost-reports.tsx)
// paints a four-tile KPI strip, a filter card (search, four chips, three
// selects, `Export CSV`), ONE card holding a six-column table - Lost report /
// Item name / Category / County / Sub-county / Lost date/time / Possible
// matches - with a footer strip and a pager, and a 300px `<aside>` for the
// selected report with two actions, `Archive record` and `Withdraw report`.
//
// WHAT THIS MODULE IS ALLOWED TO DECIDE
//   Only labels. It never requests, never re-sorts the server's newest-first
//   order, never filters server-side and never acts. The rows are the ones the
//   section already read from GET /api/admin/lost-reports, and the panel beside
//   the table reads the same row the table printed. The rules it keeps honest:
//
//   1. THE MATCH COLUMN HAS FOUR STATES, NOT TWO.
//      `possible_match_count` is nullable and the null is meaningful: the server
//      computes candidates only for reports it still matches, so `null` means
//      "no count applies" (a closed report) - it does NOT mean zero matches.
//      An archived report is stated as archived, because that is the reason it
//      is not being matched. Printing "No matches" over either would be a claim
//      the server did not make.
//
//   2. MISSING IS NOT EMPTY. A field the row does not carry prints the visible
//      LOST_REPORT_NOT_RECORDED marker - never a blank cell (which reads as
//      "nothing here") and never a zero.
//
//   3. THE KPI STRIP CLAIMS NOTHING THE SERVER DID NOT REPORT. This endpoint
//      returns a bounded page and a `hasMore` flag, and no totals at all, so
//      every tile counts the LOADED rows and says so in its hint. A tile here
//      can never be read as "how many reports exist".
//
//   4. THE CHIPS NARROW THE LOADED ROWS ONLY. They select states the rows
//      themselves carry (a match count, or none) and issue no request, exactly
//      as the stranded board's chips do - the server filters (search, status,
//      record view, county, unclassified) stay the server's.
// =============================================================================
import type { BadgeVariant } from '../../ui/Badge';
import type { AdminKpiItem } from '../shared/AdminKpiStrip';
import {
  getLostReportItemNameDisplay,
  getLostReportStatusDisplay,
} from '../../../config/lostReportPresentation';
import type { AdminLostReportListView } from '../../../services/adminLostReportsApi';

/** Printed wherever a field the drawing shows is genuinely absent. Never blank. */
export const LOST_REPORT_NOT_RECORDED = 'Not recorded';

/** Printed when the row carries no reference. A reference is the row's identity. */
export const LOST_REPORT_REFERENCE_MISSING_TEXT = 'Reference not recorded';

/** A trimmed, non-empty string, or null. Numbers are never coerced to text. */
function text(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

// -----------------------------------------------------------------------------
// DATES - ONE COPY, shared by the table, the panel and the record block
// -----------------------------------------------------------------------------
/** `28 Nov 2025, 14:00` in the console's locale, or '' when unreadable. */
export function formatLostReportDateTime(value: string | null): string {
  if (!value) return '';
  const d = new Date(value);
  if (isNaN(d.getTime())) return '';
  return d.toLocaleString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

/** "28 Nov 2025, 14:00 - 28 Nov 2025, 17:05", collapsing an identical pair. */
export function formatLostReportWindow(from: string | null, to: string | null): string {
  const a = formatLostReportDateTime(from);
  const b = formatLostReportDateTime(to);
  if (!a) return '';
  return b && b !== a ? `${a} \u2014 ${b}` : a;
}

// -----------------------------------------------------------------------------
// THE SIX DRAWN CELLS
// -----------------------------------------------------------------------------
/** The row header: the report's own reference, or the explicit missing marker. */
export function lostReportReference(row: AdminLostReportListView): string {
  return text(row.id) ?? LOST_REPORT_REFERENCE_MISSING_TEXT;
}

/** The report's status through the ONE shared presentation map. */
export function lostReportStatus(row: AdminLostReportListView): {
  label: string;
  variant: BadgeVariant;
} {
  const display = getLostReportStatusDisplay(row.status);
  return { label: display.label, variant: display.variant };
}

/** The reporter's own name for the item, through the ONE shared helper. */
export function lostReportItemName(row: AdminLostReportListView): {
  text: string;
  provided: boolean;
} {
  return getLostReportItemNameDisplay(row.item_name);
}

/**
 * The category cell. An unclassified report is NAMED as such here (rule 2):
 * the DTO's `category_id` is nullable and a blank cell would read as a bug.
 */
export function lostReportCategory(
  row: AdminLostReportListView,
  categoryName: (categoryId: string) => string,
): { text: string; classified: boolean } {
  const id = text(row.category_id);
  if (!id) return { text: 'Unclassified', classified: false };
  return { text: text(categoryName(id)) ?? LOST_REPORT_NOT_RECORDED, classified: true };
}

/** The county the report names. */
export function lostReportCounty(row: AdminLostReportListView): string {
  return text(row.county) ?? LOST_REPORT_NOT_RECORDED;
}

/** The sub-county / administrative unit, or the visible marker. */
export function lostReportSubCounty(row: AdminLostReportListView): string {
  return text(row.administrative_unit_name) ?? LOST_REPORT_NOT_RECORDED;
}

/** The drawn `County / Sub-county` pair as one line. */
export function lostReportCountyLine(row: AdminLostReportListView): string {
  return `${lostReportCounty(row)} / ${lostReportSubCounty(row)}`;
}

/** The area and landmark the reporter gave, as one line. */
export function lostReportExactPlace(row: AdminLostReportListView): string {
  const place = [text(row.location_area), text(row.location_landmark)]
    .filter((value): value is string => Boolean(value))
    .join(' \u00b7 ');
  return place || LOST_REPORT_NOT_RECORDED;
}

/** The lost window, in the server's stored instants, formatted once. */
export function lostReportLostAtText(row: AdminLostReportListView): string {
  return formatLostReportWindow(row.lost_at_from, row.lost_at_to) || LOST_REPORT_NOT_RECORDED;
}

/** When the report was created. */
export function lostReportCreatedText(row: AdminLostReportListView): string {
  return formatLostReportDateTime(row.created_at) || LOST_REPORT_NOT_RECORDED;
}

/** Whether a protected identifier is on file - the hash itself never arrives. */
export function lostReportIdentifierText(row: AdminLostReportListView): string {
  return row.has_document_number ? 'Yes' : 'No';
}

/** True when the report was archived out of the operational list. */
export function lostReportIsArchived(row: AdminLostReportListView): boolean {
  return Boolean(row.archived_at);
}

/** True only for a report the platform is still matching (the server's status). */
export function lostReportIsActive(row: AdminLostReportListView): boolean {
  return row.status === 'active' && !lostReportIsArchived(row);
}

// -----------------------------------------------------------------------------
// THE MATCH COLUMN - four states, because a null count is not a zero (rule 1)
// -----------------------------------------------------------------------------
export type LostMatchState = 'matches' | 'none' | 'closed' | 'archived';

/** Which of the four states this row is in. */
export function lostReportMatchState(row: AdminLostReportListView): LostMatchState {
  if (lostReportIsArchived(row)) return 'archived';
  const count = row.possible_match_count;
  if (count === null || count === undefined) return 'closed';
  return count > 0 ? 'matches' : 'none';
}

/** The drawn pill's words for that state, in the number the count needs. */
export function lostReportMatchText(row: AdminLostReportListView): string {
  const state = lostReportMatchState(row);
  if (state === 'archived') return 'Archived';
  if (state === 'closed') return 'Not applicable';
  const count = Number(row.possible_match_count);
  if (count > 0) return `${count} possible match${count === 1 ? '' : 'es'}`;
  return 'No matches';
}

/** Badge tone: only a real match is a warning; a closed report is not a zero. */
export function lostReportMatchVariant(row: AdminLostReportListView): BadgeVariant {
  const state = lostReportMatchState(row);
  if (state === 'matches') return 'warning';
  if (state === 'archived') return 'danger';
  if (state === 'closed') return 'code';
  return 'neutral';
}

/** The match fact as a sentence, for the record block. Invents no figure. */
export function lostReportMatchSentence(row: AdminLostReportListView): string {
  const state = lostReportMatchState(row);
  if (state === 'archived') return 'The report is archived, so it is not matched against found items.';
  if (state === 'closed') return 'The server computed no possible-match count for this report.';
  return `The server recorded ${lostReportMatchText(row).toLowerCase()}.`;
}

// -----------------------------------------------------------------------------
// THE PANEL - the drawn `div.bn` sentence and the block the drawing calls HISTORY
// -----------------------------------------------------------------------------
/**
 * The panel's note, in the only words that are true of THIS row.
 *
 * The drawing's sentence ("Matched reports are protected from withdrawal.") is
 * used exactly where the server has recorded a match. The other three cases say
 * what actually limits the row: an archived report is out of the operational
 * list, a closed report is not actionable at all, and a report with no count yet
 * can be withdrawn or archived with an audited reason.
 */
export function lostReportPanelNote(row: AdminLostReportListView): string {
  if (lostReportIsArchived(row)) {
    return 'This report is archived: it is out of the operational list and is not matched against found items. Restoring it is audited.';
  }
  if (!lostReportIsActive(row)) {
    return `This report is ${lostReportStatus(row).label.toLowerCase()}, so the operational actions below are not offered. The record stays readable.`;
  }
  if (lostReportMatchState(row) === 'matches') {
    return 'Matched reports are protected from withdrawal.';
  }
  return 'No possible match is recorded. Withdrawing or archiving this report needs an audited reason.';
}

/**
 * The drawing's `HISTORY` block cannot be reproduced: no endpoint returns a
 * lost report's timeline. These are the facts the row the server returned
 * actually carries, so the block states them and claims nothing more.
 */
export function lostReportRecordLines(row: AdminLostReportListView): string[] {
  const lines = [
    `Status ${lostReportStatus(row).label}.`,
    lostReportMatchSentence(row),
    `Created ${lostReportCreatedText(row)}.`,
    lostReportIsArchived(row)
      ? 'Archived: it does not appear in the operational list.'
      : 'Not archived: it appears in the operational list.',
  ];
  if (row.has_document_number) {
    lines.push('A protected identifier is on file; it is never shown here.');
  }
  return lines;
}


// -----------------------------------------------------------------------------
// THE DRAWN KPI STRIP - four tiles, counted from the loaded rows (rule 3)
// -----------------------------------------------------------------------------
export interface LostReportSummary {
  /** Rows in this server page - the only population the tiles may describe. */
  loaded: number;
  /** Reports still being matched, from the loaded rows. */
  active: number;
  /** Loaded reports with no category (the server labels them Unclassified). */
  unclassified: number;
  /** Loaded reports the server recorded at least one possible match for. */
  withMatches: number;
  /** Loaded reports archived out of the operational list. */
  archived: number;
  /** Where the figures came from. This board has no server totals, so: rows. */
  source: 'rows';
}

/**
 * The four drawn tiles' figures.
 *
 * There is no server total to prefer: GET /api/admin/lost-reports returns one
 * bounded page and `hasMore`, so every figure counts what this console actually
 * read. `source` says so on every tile, which is what stops a page count being
 * mistaken for the size of the queue.
 */
export function summarizeLostReports(
  rows: readonly AdminLostReportListView[],
): LostReportSummary {
  let active = 0;
  let unclassified = 0;
  let withMatches = 0;
  let archived = 0;
  for (const row of rows) {
    if (lostReportIsActive(row)) active += 1;
    if (!text(row.category_id)) unclassified += 1;
    if (lostReportMatchState(row) === 'matches') withMatches += 1;
    if (lostReportIsArchived(row)) archived += 1;
  }
  return { loaded: rows.length, active, unclassified, withMatches, archived, source: 'rows' };
}

/** The four drawn tiles, in the drawing's order. */
export function lostReportTiles(summary: LostReportSummary): AdminKpiItem[] {
  const hint = 'counted from the loaded rows';
  return [
    { key: 'active', label: 'Active reports', value: String(summary.active), hint },
    { key: 'unclassified', label: 'Unclassified', value: String(summary.unclassified), tone: 'attention', hint },
    { key: 'with-matches', label: 'With possible matches', value: String(summary.withMatches), hint },
    { key: 'archived', label: 'Archived', value: String(summary.archived), hint },
  ];
}

// -----------------------------------------------------------------------------
// THE DRAWN FILTER CARD - the chips this board can honour (rule 4)
// -----------------------------------------------------------------------------
/**
 * The three chips this board prints: All / With possible matches / No matches.
 *
 * The drawing's fourth chip is `Archived`, and the console already has that as a
 * SERVER filter (`admin-lost-archive`: Operational reports / Archived / All
 * reports), so repeating it here would be a second, weaker way to ask the same
 * question - and a client-side "archived" chip over one page cannot answer it.
 * Its `Export CSV` has no live counterpart either: there is no export route, and
 * a browser-side CSV of lost reports would be data egress with no audit row.
 * Both are recorded in docs/drawing-corrections.md.
 */
export type LostQuickFilter = 'all' | 'with-matches' | 'no-matches';

export const LOST_QUICK_FILTERS: readonly { key: LostQuickFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'with-matches', label: 'With possible matches' },
  { key: 'no-matches', label: 'No matches' },
];

/** True when a row is in the state a chip selects. `all` matches everything. */
export function lostMatchesQuick(
  row: AdminLostReportListView,
  quick: LostQuickFilter,
): boolean {
  if (quick === 'with-matches') return lostReportMatchState(row) === 'matches';
  if (quick === 'no-matches') return lostReportMatchState(row) === 'none';
  return true;
}

/** The chip narrowing, applied to the rows this server page returned. */
export function filterLostReports(
  rows: readonly AdminLostReportListView[],
  filters: { quick: LostQuickFilter },
): AdminLostReportListView[] {
  return rows.filter((row) => lostMatchesQuick(row, filters.quick));
}

/** True when a chip would narrow the loaded rows (so `Clear` is worth offering). */
export function lostReportsHasActiveFilters(filters: { quick: LostQuickFilter }): boolean {
  return filters.quick !== 'all';
}

// -----------------------------------------------------------------------------
// THE DRAWN FOOTER STRIP + PAGER (the pager is the SERVER's)
// -----------------------------------------------------------------------------
/**
 * The footer's row window, stated over the server's own page. "This server page"
 * is deliberate: the endpoint exposes `offset` / `limit` / `hasMore` and no
 * total, so nothing here may imply how many reports exist beyond what loaded.
 */
export function lostReportRowWindowText(shown: {
  count: number;
  offset: number;
  hasMore: boolean;
}): string {
  if (shown.count === 0) return 'No reports in this server page';
  const start = shown.offset + 1;
  const end = shown.offset + shown.count;
  return shown.hasMore
    ? `Showing ${start}\u2013${end} of this server page; more reports available`
    : `Showing ${start}\u2013${end} of this server page; end of the matching set`;
}

/** A stable key: the reference is normally present; the index keeps it unique. */
export function lostReportRowKey(row: AdminLostReportListView, index: number): string {
  return text(row.id) ?? `lost-report:${index}`;
}

/** The row control's accessible name - the reference and the item it names. */
export function lostReportOpenLabel(row: AdminLostReportListView): string {
  const name = lostReportItemName(row);
  return `Open lost report ${lostReportReference(row)}: ${name.text}`;
}

