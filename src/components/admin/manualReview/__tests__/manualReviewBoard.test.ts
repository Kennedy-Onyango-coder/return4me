import { describe, expect, it } from 'vitest';
import {
  MANUAL_REVIEW_EMPTY_CELL_TEXT,
  MANUAL_REVIEW_NAME_UNRECORDED_TEXT,
  MANUAL_REVIEW_NO_HUB_TEXT,
  MANUAL_REVIEW_NOT_RECORDED_TEXT,
  MANUAL_REVIEW_PAGE_SIZE,
  MANUAL_REVIEW_QUICK_FILTERS,
  filterReviewRows,
  paginateReviewRows,
  reviewAssignmentLabel,
  reviewAssignmentVariant,
  reviewAssignedHub,
  reviewDistanceLabel,
  reviewFinderReputationText,
  reviewHasActiveFilters,
  reviewInQueue,
  reviewItemName,
  reviewMatchesPeriod,
  reviewMatchesSearch,
  reviewQueueTiles,
  reviewReportedDate,
  reviewRowWindowText,
  reviewWhyFlaggedLabel,
  summarizeReviewQueue,
} from '../manualReviewBoard';

// STEP 12 (Group H - item 11). The drawn Manual Review table prints six facts per
// flagged item and the panel beside it repeats them. These tests pin the rules that
// turn a dashboard row into those cells, because every one of them is a case where
// the obvious rendering is a lie:
//   * a row with no distance has no distance - not "0 km", and not "NaN km";
//   * a row with no hub is not a row at a hub, and a hub the payload did not return
//     is an unreadable assignment rather than a blank cell;
//   * the reason a row was flagged is DERIVED from fields, so its precedence must be
//     fixed and it must never read as a stored sentence;
//   * archived and withdrawn rows are not work in progress, so they cannot inflate
//     the strip above the table that omits them.

const row = (overrides: Record<string, unknown> = {}) => ({
  id: 'R4M-342KFJ',
  item_name: 'National ID Card',
  description: 'Blue folder with a national ID and a bank card',
  location_description: 'Kencom stage, Nairobi',
  found_county: 'Nairobi',
  created_at: '2026-12-05T09:15:00.000Z',
  flaggedForReview: true,
  assigned_agent_id: 'AGT-0121',
  verified_category_id: 'national-id',
  agent_assignment_method: 'coordinate',
  agent_assignment_confidence: 'high',
  agent_assignment_distance_km: 1.234,
  needs_manual_agent_reassignment: false,
  ...overrides,
});

describe('Manual Review - a missing value is stated, never left blank', () => {
  it('prints the recorded item name', () => {
    expect(reviewItemName(row())).toBe('National ID Card');
  });

  it('falls back to the finder-reported document type, then to the marker', () => {
    expect(reviewItemName(row({ item_name: null, reported_document_type: 'Passport' }))).toBe(
      'Passport',
    );
    expect(reviewItemName(row({ item_name: '  ', reported_document_type: null }))).toBe(
      MANUAL_REVIEW_NAME_UNRECORDED_TEXT,
    );
  });

  it('never prints a stored timestamp it cannot read as a date', () => {
    expect(reviewReportedDate(row({ created_at: 'not-a-date' }))).toBe(
      MANUAL_REVIEW_NOT_RECORDED_TEXT,
    );
    expect(reviewReportedDate(row({ created_at: undefined }))).toBe(
      MANUAL_REVIEW_NOT_RECORDED_TEXT,
    );
  });
});

describe('Manual Review - a distance that does not exist is not 0 km', () => {
  it('formats a real distance to one decimal', () => {
    expect(reviewDistanceLabel(row())).toBe('1.2 km');
  });

  it('accepts a numeric string (the driver may return one)', () => {
    expect(reviewDistanceLabel(row({ agent_assignment_distance_km: '4.06' }))).toBe('4.1 km');
  });

  // The old card guarded on `!== null`, which `undefined` passes, and then ran
  // `parseFloat(undefined).toFixed(2)`: the operator read "NaN km".
  it('prints the drawn dash for null, undefined and an unparseable string', () => {
    expect(reviewDistanceLabel(row({ agent_assignment_distance_km: null }))).toBe(
      MANUAL_REVIEW_EMPTY_CELL_TEXT,
    );
    expect(reviewDistanceLabel(row({ agent_assignment_distance_km: undefined }))).toBe(
      MANUAL_REVIEW_EMPTY_CELL_TEXT,
    );
    expect(reviewDistanceLabel(row({ agent_assignment_distance_km: 'n/a' }))).toBe(
      MANUAL_REVIEW_EMPTY_CELL_TEXT,
    );
  });
});
describe('Manual Review - the Assignment cell is a state, not a guess', () => {
  it('states the hub by id, from the loaded agents list', () => {
    expect(reviewAssignedHub(row(), { 'AGT-0121': 'Kencom Hub' })).toBe('Kencom Hub');
  });

  it('states that no hub holds the row instead of printing an empty cell', () => {
    expect(reviewAssignedHub(row({ assigned_agent_id: null }), {})).toBe(
      MANUAL_REVIEW_NO_HUB_TEXT,
    );
  });

  // A hub id the payload does not carry is an unreadable assignment. Calling it
  // "no hub assigned" would hide an item that IS held somewhere.
  it('states that the hub is not in this snapshot when the id cannot be named', () => {
    expect(reviewAssignedHub(row(), {})).toBe('Assigned hub is not in this snapshot');
  });

  // The fallback hub means the matcher found nothing eligible in range. Saying
  // "Assigned to a hub" would hide the work still to do.
  it('prefers the manual-reassignment state over a present hub id', () => {
    const fallback = row({ needs_manual_agent_reassignment: true });
    expect(reviewAssignmentLabel(fallback)).toBe('Needs manual reassignment');
    expect(reviewAssignmentVariant(fallback)).toBe('danger');
  });

  it('tones an assigned row as work in progress and never as success', () => {
    expect(reviewAssignmentLabel(row())).toBe('Assigned to a hub');
    expect(reviewAssignmentVariant(row())).toBe('warning');
    expect(reviewAssignmentLabel(row({ assigned_agent_id: null }))).toBe(
      MANUAL_REVIEW_NO_HUB_TEXT,
    );
    expect(reviewAssignmentVariant(row({ assigned_agent_id: null }))).toBe('neutral');
  });
});

describe('Manual Review - why a row was flagged is derived, in one fixed order', () => {
  it('names the fallback hub first, because it is the strongest reason to act', () => {
    const both = row({ needs_manual_agent_reassignment: true, assigned_agent_id: null });
    expect(reviewWhyFlaggedLabel(both)).toBe('No hub in range');
  });

  it('names the finder reputation block second', () => {
    const blocked = row({ reputation: { rejected_reports: 4, total_reports: 5, autoFlag: true } });
    expect(reviewWhyFlaggedLabel(blocked)).toBe('Finder has poor reputation');
  });

  it('names the missing hub third, then the unverified category', () => {
    expect(reviewWhyFlaggedLabel(row({ assigned_agent_id: null }))).toBe('No hub assigned');
    expect(reviewWhyFlaggedLabel(row({ verified_category_id: null }))).toBe(
      'Category not verified',
    );
  });

  it('falls back to the flag itself and says no more than that', () => {
    expect(reviewWhyFlaggedLabel(row())).toBe('Flagged for review');
  });

  it('reads the reputation counts the row carries, and says when it carries none', () => {
    expect(
      reviewFinderReputationText(
        row({ reputation: { rejected_reports: 4, total_reports: 5, autoFlag: true } }),
      ),
    ).toBe('4 rejected of 5 reports');
    expect(reviewFinderReputationText(row())).toBe(
      'No finder reputation record in this snapshot',
    );
  });
});
describe('Manual Review - the queue is flagged, neither archived nor withdrawn', () => {
  it('accepts a flagged, live row', () => {
    expect(reviewInQueue(row())).toBe(true);
  });

  it('rejects archived, withdrawn and unflagged rows', () => {
    expect(reviewInQueue(row({ archived_at: '2026-12-06T00:00:00.000Z' }))).toBe(false);
    expect(reviewInQueue(row({ withdrawn_at: '2026-12-06T00:00:00.000Z' }))).toBe(false);
    expect(reviewInQueue(row({ flaggedForReview: false }))).toBe(false);
  });

  it('counts only queue rows, and the fourth tile counts pending proposals', () => {
    const summary = summarizeReviewQueue(
      [
        row(),
        row({ id: 'R4M-2', assigned_agent_id: null }),
        row({ id: 'R4M-3', needs_manual_agent_reassignment: true }),
        row({ id: 'R4M-4', archived_at: '2026-12-06T00:00:00.000Z' }),
        row({ id: 'R4M-5', flaggedForReview: false }),
      ],
      [{ status: 'pending' }, { status: 'approved' }],
    );
    expect(summary.loaded).toBe(5);
    expect(summary.inQueue).toBe(3);
    expect(summary.withoutHub).toBe(1);
    expect(summary.withHub).toBe(2);
    expect(summary.needsReassignment).toBe(1);
    expect(summary.pendingCategoryProposals).toBe(1);
  });
});

describe('Manual Review - the drawn strips', () => {
  it('states the four drawn tiles in the drawing order', () => {
    const tiles = reviewQueueTiles(summarizeReviewQueue([row()], []));
    expect(tiles.map((tile) => tile.key)).toEqual([
      'flagged',
      'without-hub',
      'with-hub',
      'category-proposals',
    ]);
    expect(tiles.map((tile) => tile.label)).toEqual([
      'Flagged items',
      'Without a hub',
      'With a hub',
      'Category proposals',
    ]);
  });

  it('offers only chips a row on this board can be in', () => {
    expect(MANUAL_REVIEW_QUICK_FILTERS.map((chip) => chip.key)).toEqual([
      'all',
      'needs-reassignment',
      'assigned',
    ]);
  });
});
describe('Manual Review - the card filters', () => {
  const fallback = row({ id: 'R4M-9', needs_manual_agent_reassignment: true });

  it('matches the drawn chips against the row assignment state', () => {
    const filters = { search: '', quick: 'needs-reassignment' as const, period: 'all' as const };
    expect(filterReviewRows([row(), fallback], filters)).toEqual([fallback]);
  });

  it('searches the fields the board and the panel print', () => {
    expect(reviewMatchesSearch(row(), 'kencom')).toBe(true);
    expect(reviewMatchesSearch(row(), 'AGT-0121')).toBe(false);
    expect(reviewMatchesSearch(row(), '  ')).toBe(true);
  });

  it('excludes a row whose timestamp it cannot read from every bounded period', () => {
    const now = Date.parse('2026-12-09T12:00:00.000Z');
    expect(reviewMatchesPeriod(row({ created_at: null }), '30d', now)).toBe(false);
    expect(reviewMatchesPeriod(row({ created_at: null }), 'all', now)).toBe(true);
  });

  it('windows on created_at, the only date these rows carry', () => {
    const now = Date.parse('2026-12-09T12:00:00.000Z');
    expect(reviewMatchesPeriod(row({ created_at: '2026-12-08T09:00:00.000Z' }), '7d', now)).toBe(
      true,
    );
    expect(reviewMatchesPeriod(row({ created_at: '2026-10-01T09:00:00.000Z' }), '7d', now)).toBe(
      false,
    );
    expect(reviewMatchesPeriod(row({ created_at: '2026-10-01T09:00:00.000Z' }), '30d', now)).toBe(
      false,
    );
  });

  it('reports whether any control would narrow the rows', () => {
    expect(reviewHasActiveFilters({ search: '', quick: 'all', period: 'all' })).toBe(false);
    expect(reviewHasActiveFilters({ search: ' id ', quick: 'all', period: 'all' })).toBe(true);
    expect(reviewHasActiveFilters({ search: '', quick: 'assigned', period: 'all' })).toBe(true);
    expect(reviewHasActiveFilters({ search: '', quick: 'all', period: 'today' })).toBe(true);
  });
});

describe('Manual Review - the drawn pager', () => {
  const rows = Array.from({ length: 27 }, (_, index) => row({ id: `R4M-${index + 1}` }));

  it('slices the loaded rows and reports the window it printed', () => {
    const first = paginateReviewRows(rows, 1);
    expect(first.rows).toHaveLength(MANUAL_REVIEW_PAGE_SIZE);
    expect(first.pageCount).toBe(2);
    expect(reviewRowWindowText(first)).toBe(
      `1\u2013${MANUAL_REVIEW_PAGE_SIZE} of 27 flagged items shown`,
    );

    const second = paginateReviewRows(rows, 2);
    expect(second.rows).toHaveLength(2);
    expect(reviewRowWindowText(second)).toBe('26\u201327 of 27 flagged items shown');
  });

  it('clamps an out-of-range page instead of rendering rows that are not there', () => {
    expect(paginateReviewRows(rows, 9).page).toBe(2);
    expect(paginateReviewRows(rows, 0).page).toBe(1);
    expect(paginateReviewRows(rows, Number.NaN).page).toBe(1);
  });

  it('says there is nothing to show rather than "0-0 of 0"', () => {
    const empty = paginateReviewRows([], 1);
    expect(empty.rows).toEqual([]);
    expect(empty.pageCount).toBe(1);
    expect(reviewRowWindowText(empty)).toBe('No flagged items to show');
  });
});



