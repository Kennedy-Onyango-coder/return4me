import { describe, expect, it } from 'vitest';
import fs from 'fs';
import path from 'path';
import {
  EMPTY_LEDGER_FILTERS,
  LEDGER_PAGE_SIZE,
  LEDGER_PERIOD_OPTIONS,
  LEDGER_QUICK_FILTERS,
  filterLedgerRows,
  hasActiveLedgerFilters,
  ledgerDateWindow,
  ledgerEntryOpenLabel,
  ledgerMatchText,
  ledgerRowWindowText,
  paginateLedgerRows,
  type LedgerRow,
} from '../ledgerTransactionFilters';
import { ledgerAmountDirectionLabel } from '../../settlement/ledgerPresentation';

// =============================================================================
// STEP 5 (GROUP H - item 3, Ledger) - the drawn board's filter/page arithmetic.
// =============================================================================
// The Ledger tab renders rows the bulk dashboard read already returned, so there
// is no server parameter behind its search, chips, period or pager. That makes
// this module the ONLY place those four controls do anything, and therefore the
// right place to pin: what each chip selects, that a missing timestamp is never
// guessed into a window, and that paging can never hide a row without saying so.
//
// The last block is a source-level tripwire in this repository's style: the
// contained card must keep reusing the shared trio, and it must stay free of any
// request or write.
// =============================================================================

const repoRoot = path.resolve(__dirname, '../../../../..');
const read = (rel: string) => fs.readFileSync(path.resolve(repoRoot, rel), 'utf8');

/** A fixed clock, so a window assertion cannot drift with the calendar. */
const NOW = new Date(2026, 11, 8, 15, 30, 0).getTime();
const iso = (daysAgo: number) => new Date(NOW - daysAgo * 24 * 60 * 60 * 1000).toISOString();

const rows: LedgerRow[] = [
  { id: 'TX-1', claim_id: 'CLM-1', type: 'payment_received', amount: 300, status: 'completed', created_at: iso(0) },
  { id: 'TX-2', claim_id: 'CLM-1', type: 'platform_fee', amount: 126, status: 'pending', created_at: iso(1) },
  { id: 'TX-3', claim_id: 'CLM-2', type: 'finder_payout', amount: 99, status: 'completed', created_at: iso(3) },
  { id: 'TX-4', claim_id: null, type: 'agent_payout', amount: 75, status: 'pending', created_at: iso(400) },
];

describe('Ledger filter state', () => {
  it('starts with nothing narrowing the list', () => {
    expect(hasActiveLedgerFilters(EMPTY_LEDGER_FILTERS)).toBe(false);
    expect(hasActiveLedgerFilters({ ...EMPTY_LEDGER_FILTERS, search: 'tx' })).toBe(true);
    expect(hasActiveLedgerFilters({ ...EMPTY_LEDGER_FILTERS, search: '   ' })).toBe(false);
    expect(hasActiveLedgerFilters({ ...EMPTY_LEDGER_FILTERS, direction: 'outbound' })).toBe(true);
    expect(hasActiveLedgerFilters({ ...EMPTY_LEDGER_FILTERS, period: 'last7' })).toBe(true);
  });

  it('offers the drawn five chips and the drawn period presets', () => {
    expect(LEDGER_QUICK_FILTERS).toHaveLength(5);
    expect(LEDGER_QUICK_FILTERS[0]).toMatchObject({ key: 'all', direction: 'all' });
    expect(LEDGER_PERIOD_OPTIONS.map((option) => option.value)).toEqual([
      '',
      'today',
      'last7',
      'last30',
      'thisYear',
    ]);
  });

  it('speaks the ledger table\'s own words, so a chip cannot contradict the row', () => {
    // The chip labels are the words `ledgerAmountDirectionLabel` prints in the
    // row's Direction cell - never a second vocabulary for the same fact.
    const labelFor = (direction: string) =>
      LEDGER_QUICK_FILTERS.find((chip) => chip.direction === direction)?.label;
    expect(labelFor('inbound')).toBe(ledgerAmountDirectionLabel({ type: 'payment_received' }));
    expect(labelFor('fee')).toBe(ledgerAmountDirectionLabel({ type: 'platform_fee' }));
    expect(
      ledgerAmountDirectionLabel({ type: 'finder_payout' }).startsWith(labelFor('outbound') ?? '!'),
    ).toBe(true);
  });
});


describe('Ledger filtering is presentation over the loaded rows only', () => {
  it('returns every row when nothing is applied', () => {
    expect(filterLedgerRows(rows, EMPTY_LEDGER_FILTERS, NOW)).toHaveLength(rows.length);
  });

  it('narrows by direction through the row icon classification', () => {
    expect(
      filterLedgerRows(rows, { ...EMPTY_LEDGER_FILTERS, direction: 'inbound' }, NOW).map((r) => r.id),
    ).toEqual(['TX-1']);
    expect(
      filterLedgerRows(rows, { ...EMPTY_LEDGER_FILTERS, direction: 'fee' }, NOW).map((r) => r.id),
    ).toEqual(['TX-2']);
    expect(
      filterLedgerRows(rows, { ...EMPTY_LEDGER_FILTERS, direction: 'outbound' }, NOW).map((r) => r.id),
    ).toEqual(['TX-3', 'TX-4']);
    expect(
      filterLedgerRows(rows, { ...EMPTY_LEDGER_FILTERS, direction: 'neutral' }, NOW),
    ).toHaveLength(0);
  });

  it('searches the reference and the claim id, case-insensitively and trimmed', () => {
    expect(
      filterLedgerRows(rows, { ...EMPTY_LEDGER_FILTERS, search: ' tx-3 ' }, NOW).map((r) => r.id),
    ).toEqual(['TX-3']);
    expect(
      filterLedgerRows(rows, { ...EMPTY_LEDGER_FILTERS, search: 'clm-1' }, NOW).map((r) => r.id),
    ).toEqual(['TX-1', 'TX-2']);
    expect(filterLedgerRows(rows, { ...EMPTY_LEDGER_FILTERS, search: 'nothing' }, NOW)).toHaveLength(0);
  });

  it('windows on created_at and ends the window at "now"', () => {
    expect(
      filterLedgerRows(rows, { ...EMPTY_LEDGER_FILTERS, period: 'today' }, NOW).map((r) => r.id),
    ).toEqual(['TX-1']);
    expect(
      filterLedgerRows(rows, { ...EMPTY_LEDGER_FILTERS, period: 'last7' }, NOW).map((r) => r.id),
    ).toEqual(['TX-1', 'TX-2', 'TX-3']);
    expect(
      filterLedgerRows(rows, { ...EMPTY_LEDGER_FILTERS, period: 'last30' }, NOW).map((r) => r.id),
    ).toEqual(['TX-1', 'TX-2', 'TX-3']);
    expect(
      filterLedgerRows(rows, { ...EMPTY_LEDGER_FILTERS, period: 'thisYear' }, NOW).map((r) => r.id),
    ).toEqual(['TX-1', 'TX-2', 'TX-3']);
  });

  it('never guesses an unreadable timestamp into a window', () => {
    const unreadable: LedgerRow[] = [
      { id: 'TX-X', type: 'refund', status: 'completed', created_at: null },
    ];
    expect(filterLedgerRows(unreadable, EMPTY_LEDGER_FILTERS, NOW)).toHaveLength(1);
    expect(
      filterLedgerRows(unreadable, { ...EMPTY_LEDGER_FILTERS, period: 'today' }, NOW),
    ).toHaveLength(0);
  });
});

describe('Ledger windows', () => {
  it('starts a preset at local midnight and never narrows the empty preset', () => {
    expect(ledgerDateWindow('', NOW)).toEqual({ from: null, to: null });
    const today = ledgerDateWindow('today', NOW);
    const midnight = new Date(NOW);
    midnight.setHours(0, 0, 0, 0);
    expect(today.from).toBe(midnight.getTime());
    expect(today.to).toBe(NOW);
    expect(ledgerDateWindow('thisYear', NOW).from).toBe(new Date(2026, 0, 1).getTime());
    expect(ledgerDateWindow('last30', NOW).from).toBe(new Date(2026, 10, 9).getTime());
  });
});

describe('Ledger paging states the window it shows', () => {
  const many: LedgerRow[] = Array.from({ length: LEDGER_PAGE_SIZE + 5 }, (_, index) => ({
    id: `TX-${index + 1}`,
  }));

  it('slices a fixed page size and clamps out-of-range pages', () => {
    const first = paginateLedgerRows(many, 1);
    expect(first.pageCount).toBe(2);
    expect(first.rows).toHaveLength(LEDGER_PAGE_SIZE);
    expect([first.start, first.end, first.total]).toEqual([
      1,
      LEDGER_PAGE_SIZE,
      LEDGER_PAGE_SIZE + 5,
    ]);
    const second = paginateLedgerRows(many, 2);
    expect([second.start, second.end]).toEqual([LEDGER_PAGE_SIZE + 1, LEDGER_PAGE_SIZE + 5]);
    expect(second.rows.map((row) => row.id)).toEqual(['TX-26', 'TX-27', 'TX-28', 'TX-29', 'TX-30']);
    expect(paginateLedgerRows(many, 99).page).toBe(2);
    expect(paginateLedgerRows(many, 0).page).toBe(1);
    expect(paginateLedgerRows(many, Number.NaN).page).toBe(1);
  });

  it('is total on an empty list', () => {
    const empty = paginateLedgerRows([], 3);
    expect(empty.rows).toHaveLength(0);
    expect(empty.page).toBe(1);
    expect(empty.pageCount).toBe(1);
    expect([empty.start, empty.end, empty.total]).toEqual([0, 0, 0]);
    expect(ledgerRowWindowText(empty)).toBe('No loaded transactions to show');
  });

  it('says "loaded", never "all there is"', () => {
    expect(ledgerRowWindowText(paginateLedgerRows(many, 1))).toContain('loaded transactions');
    expect(ledgerMatchText(1, 4)).toBe('1 of 4 loaded transactions match');
    expect(ledgerMatchText(4, 4)).toBe('All 4 loaded transactions shown');
    expect(ledgerMatchText(0, 0)).toBe('This dashboard read returned no ledger transactions');
  });

  it('names the row control after the reference it opens', () => {
    expect(ledgerEntryOpenLabel({ id: 'TX-1' })).toBe('Open ledger entry TX-1');
    expect(ledgerEntryOpenLabel({})).toBe('Open ledger entry unknown reference');
  });
});

describe('STEP 5 guardrails', () => {
  const transactions = read('src/components/admin/ledger/LedgerTransactions.tsx');
  const table = read('src/components/admin/ledger/LedgerTable.tsx');
  const filters = read('src/components/admin/ledger/LedgerFilters.tsx');
  const drawer = read('src/components/admin/ledger/LedgerEntryDetail.tsx');
  const adminView = read('src/components/AdminView.tsx');
  const bundle = [transactions, table, filters, drawer].join('\n');

  it('reuses the shared trio instead of re-drawing one', () => {
    expect(table).toContain('<AdminDataTable');
    expect(table).toContain('<AdminTableFrame');
    expect(filters).toContain('<AdminFilterBar');
    expect(drawer).toContain('<AdminDetailDrawer');
  });

  it('issues no request and writes nothing', () => {
    for (const source of [transactions, table, filters, drawer]) {
      expect(source).not.toMatch(/\bfetch\s*\(/);
      expect(source).not.toMatch(/axios/);
      expect(source).not.toMatch(/apiFetch/);
      expect(source).not.toMatch(/method:\s*['"](POST|PATCH|PUT|DELETE)['"]/);
    }
    expect(bundle).not.toContain('window.prompt');
    expect(bundle).not.toContain('window.confirm');
  });

  it('keeps the ledger name and hands the section its one region', () => {
    // The two settlement suites slice AdminView between the pending-settlement
    // rows and this literal, so the name must stay in the section that owns it.
    expect(adminView).toContain("regionLabel={'Recent ledger transactions'}");
    expect(adminView).toContain('<LedgerTransactions');
    expect(adminView).toContain('<LedgerQueueSummary rows={dashboardData.pendingSettlements} />');
    // The table itself is no longer inline: one surface, one owner.
    expect(adminView).not.toContain('dashboardData.ledger.map(');
  });

  it('states no total, because the ledger payload publishes none', () => {
    expect(bundle).not.toMatch(/\.reduce\s*\(/);
  });
});

