import { describe, expect, it } from 'vitest';
import {
  LOST_QUICK_FILTERS,
  LOST_REPORT_NOT_RECORDED,
  filterLostReports,
  formatLostReportDateTime,
  formatLostReportWindow,
  lostMatchesQuick,
  lostReportCategory,
  lostReportCountyLine,
  lostReportCreatedText,
  lostReportExactPlace,
  lostReportIdentifierText,
  lostReportIsActive,
  lostReportIsArchived,
  lostReportItemName,
  lostReportLostAtText,
  lostReportMatchSentence,
  lostReportMatchState,
  lostReportMatchText,
  lostReportMatchVariant,
  lostReportOpenLabel,
  lostReportPanelNote,
  lostReportRecordLines,
  lostReportReference,
  lostReportRowKey,
  lostReportRowWindowText,
  lostReportStatus,
  lostReportTiles,
  lostReportsHasActiveFilters,
  summarizeLostReports,
} from '../lostReportsBoard';
import type { AdminLostReportListView } from '../../../../services/adminLostReportsApi';

// =============================================================================
// STEP 11 (GROUP H - item 10) — THE DRAWN LOST-REPORT BOARD'S READ MODEL
// =============================================================================
// The panel beside the table is where an administrator classifies a report, or
// withdraws/archives one with an audited reason, so the model that feeds it is
// asserted field by field:
//
//   1. the match column has FOUR states, because the DTO's nullable
//      `possible_match_count` means "no count applies" on a closed report - not
//      zero matches - and an archived report is stated as archived;
//   2. a missing field is NAMED, never blank;
//   3. the four drawn tiles count the loaded rows and SAY so, because the
//      endpoint returns no totals;
//   4. the chips narrow the loaded rows and never claim to be a server filter.
// =============================================================================

const BASE: AdminLostReportListView = {
  id: 'LR-5521',
  status: 'active',
  category_id: 'wallet-with-contents',
  item_name: 'Brown leather wallet',
  photo_url: null,
  county: 'Nairobi City',
  administrative_unit_id: 'westlands',
  administrative_unit_name: 'Westlands',
  location_area: 'Sarit Centre',
  location_landmark: 'Main entrance',
  lost_at_from: '2025-11-28T14:00:00.000Z',
  lost_at_to: null,
  has_document_number: false,
  possible_match_count: 0,
  created_at: '2025-11-28T16:10:00.000Z',
  updated_at: null,
  archived_at: null,
};

const row = (overrides: Partial<AdminLostReportListView> = {}): AdminLostReportListView => ({
  ...BASE,
  ...overrides,
});

const categoryName = (id: string) => (id === 'wallet-with-contents' ? 'Wallet with contents' : id);

describe('STEP 11 lost-report board: the six drawn cells', () => {
  it('names the reference, and names its absence rather than printing nothing', () => {
    expect(lostReportReference(row())).toBe('LR-5521');
    expect(lostReportReference(row({ id: '' }))).toBe('Reference not recorded');
    expect(lostReportReference(row({ id: '   ' }))).toBe('Reference not recorded');
  });

  it('presents the status through the ONE shared map, raw token and all', () => {
    expect(lostReportStatus(row())).toEqual({ label: 'Active', variant: 'info' });
    // An unknown status keeps its token instead of rendering blank.
    expect(lostReportStatus(row({ status: 'unexpected_state' }))).toEqual({
      label: 'unexpected_state',
      variant: 'neutral',
    });
  });

  it('renders the reporter\u2019s item name through the shared helper', () => {
    expect(lostReportItemName(row())).toEqual({ text: 'Brown leather wallet', provided: true });
    expect(lostReportItemName(row({ item_name: null }))).toEqual({ text: 'Not provided', provided: false });
  });

  it('names an unclassified report instead of leaving the cell empty', () => {
    expect(lostReportCategory(row(), categoryName)).toEqual({
      text: 'Wallet with contents',
      classified: true,
    });
    expect(lostReportCategory(row({ category_id: null }), categoryName)).toEqual({
      text: 'Unclassified',
      classified: false,
    });
  });

  it('prints county / sub-county as the drawn pair, and the exact place beneath it', () => {
    expect(lostReportCountyLine(row())).toBe('Nairobi City / Westlands');
    expect(lostReportCountyLine(row({ county: '' }))).toBe(`${LOST_REPORT_NOT_RECORDED} / Westlands`);
    expect(lostReportExactPlace(row())).toBe('Sarit Centre \u00b7 Main entrance');
    expect(lostReportExactPlace(row({ location_area: '', location_landmark: null }))).toBe(
      LOST_REPORT_NOT_RECORDED,
    );
  });

  it('formats the lost window and the created instant once, for the table and the panel', () => {
    const formatted = formatLostReportDateTime('2025-11-28T14:00:00.000Z');
    expect(formatted).toContain('2025');
    expect(lostReportLostAtText(row())).toBe(formatted);
    expect(lostReportCreatedText(row())).toContain('2025');
    // Unreadable or absent values take the visible marker, never ''.
    expect(lostReportLostAtText(row({ lost_at_from: null }))).toBe(LOST_REPORT_NOT_RECORDED);
    expect(lostReportCreatedText(row({ created_at: null }))).toBe(LOST_REPORT_NOT_RECORDED);
    expect(formatLostReportWindow(null, null)).toBe('');
  });

  it('states whether a protected identifier is on file, and never the identifier', () => {
    expect(lostReportIdentifierText(row())).toBe('No');
    expect(lostReportIdentifierText(row({ has_document_number: true }))).toBe('Yes');
  });

  it('separates archived from active, and never calls a closed report active', () => {
    expect(lostReportIsActive(row())).toBe(true);
    expect(lostReportIsArchived(row())).toBe(false);
    expect(lostReportIsArchived(row({ archived_at: '2025-12-01T00:00:00.000Z' }))).toBe(true);
    // Archived wins over an 'active' status: it is out of the operational list.
    expect(lostReportIsActive(row({ archived_at: '2025-12-01T00:00:00.000Z' }))).toBe(false);
    expect(lostReportIsActive(row({ status: 'resolved' }))).toBe(false);
  });
});


describe('STEP 11 lost-report board: the match column has four states', () => {
  it('treats a null count as "not applicable", not as zero matches', () => {
    expect(lostReportMatchState(row({ possible_match_count: null }))).toBe('closed');
    expect(lostReportMatchText(row({ possible_match_count: null }))).toBe('Not applicable');
    expect(lostReportMatchVariant(row({ possible_match_count: null }))).toBe('code');
  });

  it('states a real count in the number it needs, and a zero as no matches', () => {
    expect(lostReportMatchState(row({ possible_match_count: 1 }))).toBe('matches');
    expect(lostReportMatchText(row({ possible_match_count: 1 }))).toBe('1 possible match');
    expect(lostReportMatchText(row({ possible_match_count: 9 }))).toBe('9 possible matches');
    expect(lostReportMatchVariant(row({ possible_match_count: 1 }))).toBe('warning');
    expect(lostReportMatchState(row({ possible_match_count: 0 }))).toBe('none');
    expect(lostReportMatchText(row())).toBe('No matches');
    expect(lostReportMatchVariant(row())).toBe('neutral');
  });

  it('says archived when archived, whatever the count says', () => {
    const archived = row({ possible_match_count: 3, archived_at: '2025-12-01T00:00:00.000Z' });
    expect(lostReportMatchState(archived)).toBe('archived');
    expect(lostReportMatchText(archived)).toBe('Archived');
    expect(lostReportMatchVariant(archived)).toBe('danger');
  });

  it('describes the match fact in a sentence without inventing a figure', () => {
    expect(lostReportMatchSentence(row())).toBe('The server recorded no matches.');
    expect(lostReportMatchSentence(row({ possible_match_count: 2 }))).toBe(
      'The server recorded 2 possible matches.',
    );
    expect(lostReportMatchSentence(row({ possible_match_count: null }))).toBe(
      'The server computed no possible-match count for this report.',
    );
    expect(lostReportMatchSentence(row({ archived_at: '2025-12-01T00:00:00.000Z' }))).toBe(
      'The report is archived, so it is not matched against found items.',
    );
  });
});

describe('STEP 11 lost-report board: the panel note and record block', () => {
  it('uses the drawn protection sentence only where a match exists', () => {
    expect(lostReportPanelNote(row({ possible_match_count: 1 }))).toBe(
      'Matched reports are protected from withdrawal.',
    );
  });

  it('says why the actions are not offered on an archived or closed report', () => {
    expect(lostReportPanelNote(row({ archived_at: '2025-12-01T00:00:00.000Z' }))).toContain('archived');
    expect(lostReportPanelNote(row({ status: 'resolved' }))).toContain('resolved');
    expect(lostReportPanelNote(row())).toContain('No possible match is recorded');
  });

  it('states the facts the row carries instead of an invented history', () => {
    const lines = lostReportRecordLines(row());
    expect(lines[0]).toBe('Status Active.');
    expect(lines.join(' ')).toContain('Not archived: it appears in the operational list.');
    // The identifier is acknowledged, never reproduced.
    expect(lostReportRecordLines(row({ has_document_number: true })).join(' ')).toContain(
      'A protected identifier is on file; it is never shown here.',
    );
    expect(lostReportRecordLines(row({ has_document_number: true })).join(' ')).not.toContain('hash');
  });
});


describe('STEP 11 lost-report board: the drawn KPI strip counts what it read', () => {
  const rows = [
    row({ id: 'LR-1', possible_match_count: 2 }),
    row({ id: 'LR-2', category_id: null, possible_match_count: 0 }),
    row({ id: 'LR-3', status: 'resolved', possible_match_count: null }),
    row({ id: 'LR-4', archived_at: '2025-12-01T00:00:00.000Z', possible_match_count: null }),
  ];

  it('classifies the loaded rows', () => {
    expect(summarizeLostReports(rows)).toEqual({
      loaded: 4,
      active: 2,
      unclassified: 1,
      withMatches: 1,
      archived: 1,
      source: 'rows',
    });
  });

  it('says on every tile that the figure counts the loaded rows', () => {
    const tiles = lostReportTiles(summarizeLostReports(rows));
    expect(tiles.map((tile) => tile.label)).toEqual([
      'Active reports',
      'Unclassified',
      'With possible matches',
      'Archived',
    ]);
    expect(tiles.map((tile) => tile.value)).toEqual(['2', '1', '1', '1']);
    expect(tiles.every((tile) => tile.hint === 'counted from the loaded rows')).toBe(true);
  });

  it('never claims a total for an empty page', () => {
    expect(summarizeLostReports([])).toEqual({
      loaded: 0,
      active: 0,
      unclassified: 0,
      withMatches: 0,
      archived: 0,
      source: 'rows',
    });
  });
});

describe('STEP 11 lost-report board: the chips narrow the loaded rows', () => {
  const rows = [
    row({ id: 'LR-1', possible_match_count: 2 }),
    row({ id: 'LR-2', possible_match_count: 0 }),
    row({ id: 'LR-3', possible_match_count: null }),
  ];

  it('prints the three chips this board can honour, in order', () => {
    expect(LOST_QUICK_FILTERS.map((chip) => chip.label)).toEqual([
      'All',
      'With possible matches',
      'No matches',
    ]);
  });

  it('selects by the row\u2019s own match state, and leaves a closed report under All only', () => {
    expect(rows.filter((r) => lostMatchesQuick(r, 'with-matches')).map((r) => r.id)).toEqual(['LR-1']);
    expect(rows.filter((r) => lostMatchesQuick(r, 'no-matches')).map((r) => r.id)).toEqual(['LR-2']);
    expect(filterLostReports(rows, { quick: 'all' })).toHaveLength(3);
    // A null count is not a zero, so the closed report is not in "No matches".
    expect(filterLostReports(rows, { quick: 'no-matches' }).map((r) => r.id)).not.toContain('LR-3');
  });

  it('knows when a chip is narrowing anything', () => {
    expect(lostReportsHasActiveFilters({ quick: 'all' })).toBe(false);
    expect(lostReportsHasActiveFilters({ quick: 'with-matches' })).toBe(true);
  });
});

describe('STEP 11 lost-report board: the drawn footer strip and the row controls', () => {
  it('states the server page window without implying a total', () => {
    expect(lostReportRowWindowText({ count: 25, offset: 0, hasMore: true })).toBe(
      'Showing 1\u201325 of this server page; more reports available',
    );
    expect(lostReportRowWindowText({ count: 4, offset: 24, hasMore: false })).toBe(
      'Showing 25\u201328 of this server page; end of the matching set',
    );
    expect(lostReportRowWindowText({ count: 0, offset: 0, hasMore: false })).toBe(
      'No reports in this server page',
    );
  });

  it('keys rows by reference and names the row control after the report it opens', () => {
    expect(lostReportRowKey(row(), 0)).toBe('LR-5521');
    expect(lostReportRowKey(row({ id: '' }), 3)).toBe('lost-report:3');
    expect(lostReportOpenLabel(row())).toBe('Open lost report LR-5521: Brown leather wallet');
  });
});
