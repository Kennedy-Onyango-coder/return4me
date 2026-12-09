import { describe, expect, it } from 'vitest';
import { mapAdminNotificationItem, type AdminNotificationRow } from '../../../../services/adminNotificationsApi';
import { NOT_RECORDED_TEXT } from '../notificationOutboxPresentation';
import {
  OUTBOX_LOADED_ROWS_NOTE,
  OUTBOX_NO_ERROR_TEXT,
  OUTBOX_NOT_RECORDED_TEXT,
  OUTBOX_PERIODS,
  OUTBOX_QUICK_FILTERS,
  filterOutboxRows,
  outboxAgeLabel,
  outboxAttempts,
  outboxCanResend,
  outboxErrorNote,
  outboxHasActiveFilters,
  outboxIdLabel,
  outboxMatchesPeriod,
  outboxMatchesQuick,
  outboxMatchesSearch,
  outboxOpenLabel,
  outboxRecordLines,
  outboxRecordedAt,
  outboxRecipient,
  outboxResendRefusal,
  outboxRowKey,
  outboxRowWindowText,
  outboxStatusLabel,
  outboxStatusMeaning,
  outboxTiles,
  selectOutboxRow,
  summarizeOutbox,
} from '../notificationOutboxBoard';

// =============================================================================
// STEP 13 (Group H item 12) - THE OUTBOX BOARD'S READ MODEL
// =============================================================================
// The rules this file pins are the ones that keep a cell from stating a fact the
// server never sent: the tiles count only the rows this read returned, a missing
// value is never blank and never zero, an age is printed only when there is one,
// the chips and the re-send control are ONE predicate, and the search and period
// narrow the loaded rows rather than claiming to be server filters.
// Fixtures are built through the REAL mapper, so the row shape under test is the
// shape the panel actually receives.
// =============================================================================

/** 2026-01-08T12:00:00Z - the injected "now" for every dated assertion. */
const NOW = Date.parse('2026-01-08T12:00:00.000Z');
const DAY = 24 * 60 * 60 * 1000;

function row(overrides: Record<string, unknown> = {}): AdminNotificationRow {
  const mapped = mapAdminNotificationItem({
    id: 'ne-1',
    eventType: 'ITEM_HANDED_OVER',
    channel: 'email',
    provider: 'resend',
    status: 'retryable_failure',
    recipientReference: 'o***@example.com',
    lastError: 'provider_550_message_rejected',
    businessReference: 'CLM-1',
    retryClass: 'reconstructable',
    retryable: true,
    attemptCount: 2,
    retryAttemptCount: 1,
    createdAt: '2026-01-08T09:00:00.000Z',
    updatedAt: '2026-01-08T09:05:00.000Z',
    sentAt: null,
    nextAttemptAt: null,
    ...overrides,
  });
  if (!mapped) throw new Error('fixture did not map');
  return mapped;
}

describe('a missing value is never blank and never zero', () => {
  it('prints the console\u2019s words for an absent recipient, id, timestamp and error', () => {
    const empty = row({
      id: null,
      recipientReference: null,
      createdAt: null,
      lastError: null,
    });
    expect(outboxRecipient(empty)).toBe(NOT_RECORDED_TEXT);
    expect(outboxIdLabel(empty)).toBe('Notification id not recorded');
    expect(outboxRecordedAt(empty)).toBe(OUTBOX_NOT_RECORDED_TEXT);
    expect(outboxErrorNote(empty)).toBe(OUTBOX_NO_ERROR_TEXT);
    expect(OUTBOX_NOT_RECORDED_TEXT).toBe(NOT_RECORDED_TEXT);
  });

  it('says an attempt history was not recorded rather than printing 0', () => {
    expect(outboxAttempts(row({ attemptCount: null, retryAttemptCount: null })))
      .toBe('Attempts not recorded');
    expect(outboxAttempts(row())).toBe('2 attempts, 1 retry');
  });

  it('prints every RECORD line, marking the ones this row does not carry', () => {
    const lines = outboxRecordLines(row({ provider: null, retryClass: null, businessReference: null }));
    expect(lines.map((line) => line.label)).toEqual([
      'Provider',
      'Rebuild',
      'Business reference',
      'Next automatic attempt',
      'Sent at',
      'Last updated',
    ]);
    const byKey = Object.fromEntries(lines.map((line) => [line.key, line.value]));
    expect(byKey.provider).toBe(NOT_RECORDED_TEXT);
    expect(byKey['retry-class']).toBe(NOT_RECORDED_TEXT);
    expect(byKey['business-reference']).toBe(NOT_RECORDED_TEXT);
    expect(byKey['sent-at']).toBe(NOT_RECORDED_TEXT);
  });
});

describe('an age is printed only when the payload carried a timestamp', () => {
  it('returns no phrase at all for the mapper\u2019s "unknown" age', () => {
    expect(outboxAgeLabel(row({ createdAt: null }))).toBeNull();
    expect(outboxAgeLabel(row({ createdAt: 'not-a-date' }))).toBeNull();
  });

  it('returns the phrase when there is one', () => {
    expect(outboxAgeLabel(row({ createdAt: new Date(NOW - 3 * DAY).toISOString() }))).toMatch(/ago$/);
    expect(outboxAgeLabel(row({ createdAt: new Date(NOW - 3 * DAY).toISOString() }))).not.toBeNull();
  });
});

describe('the chips and the re-send control are one predicate', () => {
  it('offers the drawing\u2019s three chips in its order', () => {
    expect(OUTBOX_QUICK_FILTERS.map((chip) => chip.label)).toEqual([
      'All',
      'Can re-send',
      'Needs a person',
    ]);
  });

  it('selects exactly the rows the server would re-send, and the rest', () => {
    const eligible = row();
    const unknown = row({ id: 'ne-2', status: 'unknown' });
    const permanent = row({ id: 'ne-3', status: 'permanent_failure' });
    const legacy = row({ id: 'ne-4', status: 'failed', retryable: false });

    expect(outboxCanResend(eligible)).toBe(true);
    expect([unknown, permanent, legacy].map(outboxCanResend)).toEqual([false, false, false]);

    expect(outboxMatchesQuick(eligible, 'can-resend')).toBe(true);
    expect(outboxMatchesQuick(unknown, 'can-resend')).toBe(false);
    expect(outboxMatchesQuick(unknown, 'needs-a-person')).toBe(true);
    expect([eligible, unknown, permanent, legacy].every((r) => outboxMatchesQuick(r, 'all'))).toBe(true);
  });

  it('states why a row cannot be re-sent, in the same words the panel prints', () => {
    expect(outboxResendRefusal(row({ status: 'unknown' }))).toContain('Only a retryable failure can be re-sent');
    expect(outboxResendRefusal(row({ retryable: false }))).toContain('does not rebuild');
  });
});

describe('the period window runs over the loaded rows and nothing else', () => {
  it('offers the drawing\u2019s four periods plus the honest default', () => {
    expect(OUTBOX_PERIODS.map((period) => period.key)).toEqual(['all', '30d', '7d', 'today', 'year']);
    expect(OUTBOX_PERIODS[0].label).toBe('All recorded dates');
  });

  it('matches a row inside the window and not one outside it', () => {
    const inside = row({ createdAt: new Date(NOW - 2 * DAY).toISOString() });
    const outside = row({ createdAt: new Date(NOW - 10 * DAY).toISOString() });
    expect(outboxMatchesPeriod(inside, '7d', NOW)).toBe(true);
    expect(outboxMatchesPeriod(outside, '7d', NOW)).toBe(false);
    expect(outboxMatchesPeriod(outside, '30d', NOW)).toBe(true);
  });

  it('refuses to place a row with no readable timestamp inside a bounded window', () => {
    const undated = row({ createdAt: null });
    expect(outboxMatchesPeriod(undated, 'today', NOW)).toBe(false);
    expect(outboxMatchesPeriod(undated, '30d', NOW)).toBe(false);
    // ...but it is still there under the honest "all" default.
    expect(outboxMatchesPeriod(undated, 'all', NOW)).toBe(true);
  });
});

describe('the search is scoped to the loaded rows', () => {
  it('finds the masked recipient, the event type, the reference and the error', () => {
    const target = row();
    expect(outboxMatchesSearch(target, 'o***@example.com')).toBe(true);
    expect(outboxMatchesSearch(target, 'item_handed_over')).toBe(true);
    expect(outboxMatchesSearch(target, 'clm-1')).toBe(true);
    expect(outboxMatchesSearch(target, 'provider_550')).toBe(true);
    expect(outboxMatchesSearch(target, 'nothing-like-this')).toBe(false);
  });

  it('treats an empty query as "everything"', () => {
    expect(outboxMatchesSearch(row(), '   ')).toBe(true);
  });
});

describe('the three client-side controls, as one function', () => {
  const rows = [
    row(),
    row({ id: 'ne-2', status: 'unknown', recipientReference: 'x***@example.com' }),
    row({ id: 'ne-3', status: 'permanent_failure', createdAt: new Date(NOW - 20 * DAY).toISOString() }),
  ];

  it('narrows by search, chip and period together', () => {
    expect(filterOutboxRows(rows, { search: '', quick: 'all', period: 'all' }, NOW)).toHaveLength(3);
    expect(filterOutboxRows(rows, { search: '', quick: 'can-resend', period: 'all' }, NOW)).toHaveLength(1);
    expect(filterOutboxRows(rows, { search: '', quick: 'needs-a-person', period: 'all' }, NOW)).toHaveLength(2);
    expect(filterOutboxRows(rows, { search: '', quick: 'all', period: '7d' }, NOW)).toHaveLength(2);
    expect(filterOutboxRows(rows, { search: 'x***', quick: 'all', period: 'all' }, NOW)).toHaveLength(1);
  });

  it('knows when nothing is narrowing the board', () => {
    expect(outboxHasActiveFilters({ search: '', quick: 'all', period: 'all' })).toBe(false);
    expect(outboxHasActiveFilters({ search: ' ', quick: 'all', period: 'all' })).toBe(false);
    expect(outboxHasActiveFilters({ search: '', quick: 'needs-a-person', period: 'all' })).toBe(true);
    expect(outboxHasActiveFilters({ search: '', quick: 'all', period: 'today' })).toBe(true);
  });
});

describe('the drawn KPI strip counts only what this read returned', () => {
  const rows = [
    row(),
    row({ id: 'ne-2', status: 'unknown', retryAttemptCount: 0 }),
    row({
      id: 'ne-3',
      status: 'permanent_failure',
      createdAt: new Date(NOW - 20 * DAY).toISOString(),
      retryAttemptCount: 2,
    }),
  ];

  it('summarizes the loaded rows and nothing else', () => {
    const summary = summarizeOutbox(rows, NOW);
    expect(summary.loaded).toBe(3);
    expect(summary.failedLast7Days).toBe(2);
    expect(summary.resent).toBe(2);
    expect(summary.retryableNow).toBe(1);
    expect(summary.unknownOutcome).toBe(1);
    expect(summary.permanentFailure).toBe(1);
  });

  it('renders four tiles, none of them a delivered figure', () => {
    const tiles = outboxTiles(summarizeOutbox(rows, NOW));
    expect(tiles.map((tile) => tile.label)).toEqual([
      'Failed, 7 days',
      'Re-sent',
      'Retryable now',
      'Read window',
    ]);
    expect(tiles[0].value).toBe('2');
    expect(tiles[0].hint).toBe(OUTBOX_LOADED_ROWS_NOTE);
    // The drawing's `SENT, 24H` cannot be counted from a failures-only read.
    expect(tiles[3].value).toBe('Newest 200 max');
    expect(tiles[3].hint).toContain('3 rows in this read');
    expect(tiles.map((tile) => tile.label)).not.toContain('Sent, 24h');
  });
});

describe('the footer strip states the real window', () => {
  it('names the page and the loaded total, never a server total', () => {
    expect(outboxRowWindowText({
      firstIndex: 1, lastIndex: 1, total: 1, page: 1, pageCount: 1,
    })).toBe('1\u20131 of 1 rows this read returned \u00b7 page 1 of 1');
  });

  it('says so when there is nothing to show', () => {
    expect(outboxRowWindowText({
      firstIndex: null, lastIndex: null, total: 0, page: 1, pageCount: 1,
    })).toBe('No notifications to show');
  });
});

describe('selection is tri-valued, like every other ported board', () => {
  const page = [row(), row({ id: 'ne-2' })];

  it('opens the first row of the page when nobody has chosen', () => {
    const selection = selectOutboxRow(page, undefined);
    expect(selection.id).toBe('ne-1');
    expect(selection.row?.id).toBe('ne-1');
  });

  it('honours a pick that is on the page', () => {
    expect(selectOutboxRow(page, 'ne-2').id).toBe('ne-2');
  });

  it('falls back to the first row of the page for a pick that is not on it', () => {
    expect(selectOutboxRow(page, 'ne-99').id).toBe('ne-1');
  });

  it('stays closed when the operator closed it', () => {
    expect(selectOutboxRow(page, null)).toEqual({ row: null, id: null });
  });

  it('has nothing to open on an empty page', () => {
    expect(selectOutboxRow([], undefined)).toEqual({ row: null, id: null });
  });
});

describe('row identity and the row control\u2019s name', () => {
  it('keys by the server id, falling back to the index', () => {
    expect(outboxRowKey(row(), 0)).toBe('ne-1');
    expect(outboxRowKey(row({ id: null }), 4)).toBe('outbox:4');
  });

  it('names the row with its id, event type and recorded time', () => {
    expect(outboxOpenLabel(row())).toContain('Open notification ne-1');
    expect(outboxOpenLabel(row())).toContain('ITEM_HANDED_OVER');
  });

  it('reports the status label and its meaning from the server\u2019s vocabulary', () => {
    expect(outboxStatusLabel(row())).toBe('Retryable failure');
    expect(outboxStatusMeaning(row({ status: 'unknown' }))).toContain('may already have arrived');
    expect(outboxStatusLabel(row({ status: 'delivered' }))).toContain('Unrecognised status');
  });
});
