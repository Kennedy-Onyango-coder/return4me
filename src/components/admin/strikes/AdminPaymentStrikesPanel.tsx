// STEP 15 (GROUP H - item 14, Payment Strikes) - THE DRAWN BOARD.
//
// THE DRAWING, ON THE SAME ONE READ
//   reference/jsx/AdminOps--payment-strikes.tsx is a four-tile KPI strip, a filter
//   card (search + three chips + `Period` + `Export CSV`), ONE data-table card with
//   its footer strip, and a 300px panel beside it. The live console was a single
//   card: a four-column table inside a bordered box, a `Reload list` button in a row
//   above it, no tiles, no filters, no selection and no panel.
//
// THE ONE READ IT DRIVES (already existed; not new)
//   GET /api/admin/payment-strikes -> { success, strikes } from
//   `db.getAllPaymentStrikes()`, which returns each `claim_payment_strikes` row plus
//   the derived `active_strike_count`. The clear stays where it was, in `AdminView`:
//   `POST /api/admin/payment-strikes/:phone/clear` behind a confirmation modal,
//   with `db.logAudit('ADMIN_CLEAR_PAYMENT_STRIKES')` on the server. This panel
//   issues NEITHER - the clear is a callback it is handed.
//
// WHAT THIS PANEL OWNS
//   The card's local filters (search, chips, period, paging), the tri-valued row
//   selection, and the words that keep the two control classes apart: search, chips
//   and period narrow the rows this read returned, `Refresh` asks the server again.
//   It never invents a total and never prints a zero for a figure the payload did
//   not carry.
//
// DELIBERATE DEVIATIONS FROM THE DRAWING (also in docs/drawing-corrections.md)
//   * `Export CSV` -> `Clear filters`. There is no export endpoint, and a CSV of
//     phone numbers with payment-failure history is unequalled egress of personal
//     data with no audit row behind it.
//   * `CLEARED, 30 DAYS` tile -> `CLEARED BY ADMIN`, counted from
//     `is_cleared_by_admin` on the rows in this read: the aggregate row carries no
//     per-clear timestamp that this read returns, and a fully cleared phone is
//     filtered out of it entirely, so a 30-day window cannot be computed.
//   * the drawn `Last 30 days` default -> `All time`. A row whose `last_strike_at`
//     was never recorded is kept in every period; defaulting to a window would hide
//     rows on first paint for no reason the operator chose.
//   * the drawn `Action` cells are empty; they carry the console's per-row clear,
//     so the six drawn columns are all real and no capability was lost.
//   * the panel's `USR-3311` id line -> the stored phone number: the strike record
//     is keyed by the phone and no admin endpoint returns a user id for it.
import React, { useMemo, useState } from 'react';
import { RefreshCw, ShieldCheck } from 'lucide-react';
import AdminKpiStrip from '../shared/AdminKpiStrip';
import Banner from '../../ui/Banner';
import Button from '../../ui/Button';
import EmptyState from '../../ui/EmptyState';
import Input from '../../ui/Input';
import Select from '../../ui/Select';
import Skeleton from '../../ui/Skeleton';
import { ICON_SIZE } from '../../ui/iconSize';
import AdminPaymentStrikeTable from './AdminPaymentStrikeTable';
import AdminPaymentStrikeDetail from './AdminPaymentStrikeDetail';
import {
  STRIKE_CHIPS,
  STRIKE_FILTER_SCOPE_NOTE,
  STRIKE_PERIODS,
  STRIKE_SCOPE_NOTE,
  filterStrikeRows,
  paginateStrikeRows,
  selectStrikeRow,
  strikeHasActiveFilters,
  strikeIsBlocked,
  strikeRowKey,
  strikeRowWindowText,
  strikeTiles,
  type AdminPaymentStrikeRow,
  type StrikeCardFilters,
  type StrikeChipKey,
  type StrikePeriodKey,
} from './strikesBoard';

export const ADMIN_PAYMENT_STRIKES_PANEL_ID = 'admin-payment-strikes-panel';

const SEARCH_ID = 'admin-payment-strikes-search';
const CHIP_GROUP_LABEL = 'Quick filters';
const PERIOD_SELECT_ID = 'admin-payment-strikes-period';

export interface AdminPaymentStrikesPanelProps {
  /** `GET /api/admin/payment-strikes`, exactly as the server returned it. */
  strikes: readonly AdminPaymentStrikeRow[];
  /** True while the read is in flight. */
  loading: boolean;
  /**
   * True when the LAST read failed. An empty board must never be shown as "nobody
   * has a strike" when the read simply did not answer.
   */
  readFailed?: boolean;
  /** True while a console action (the clear) is in flight. */
  saving?: boolean;
  /** Asks the caller to run its guarded clear for this row. */
  onClearStrikes: (row: AdminPaymentStrikeRow) => void;
  /** Re-reads the endpoint. The ONLY control that asks the server again. */
  onRefresh: () => void;
}

export default function AdminPaymentStrikesPanel({
  strikes,
  loading,
  readFailed = false,
  saving = false,
  onClearStrikes,
  onRefresh,
}: AdminPaymentStrikesPanelProps) {
  const [search, setSearch] = useState('');
  const [chip, setChip] = useState<StrikeChipKey>('all');
  const [period, setPeriod] = useState<StrikePeriodKey>('all');
  const [page, setPage] = useState(1);
  // Tri-valued: undefined = nobody chose (first row open), null = closed, key = that row.
  const [chosenRowKey, setChosenRowKey] = useState<string | null | undefined>(undefined);

  const filters = useMemo<StrikeCardFilters>(
    () => ({ search, chip, period }),
    [search, chip, period],
  );
  const visibleRows = useMemo(() => filterStrikeRows(strikes, filters), [strikes, filters]);
  const pageData = useMemo(
    () => paginateStrikeRows(visibleRows, page),
    [visibleRows, page],
  );
  const selection = selectStrikeRow(pageData.rows, chosenRowKey);
  const tiles = useMemo(() => strikeTiles(strikes), [strikes]);
  const blocked = useMemo(() => strikes.filter((row) => strikeIsBlocked(row)).length, [strikes]);

  const anyFilterActive = strikeHasActiveFilters(filters);
  const hasLoadedRows = strikes.length > 0;
  const hasVisibleRows = pageData.total > 0;
  const nothingReadYet = loading && !hasLoadedRows;

  const changeSearch = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const changeChip = (next: StrikeChipKey) => {
    setChip(next);
    setPage(1);
  };

  const changePeriod = (next: StrikePeriodKey) => {
    setPeriod(next);
    setPage(1);
  };

  const clearFilters = () => {
    setSearch('');
    setChip('all');
    setPeriod('all');
    setPage(1);
  };

  return (
    <section
      id={ADMIN_PAYMENT_STRIKES_PANEL_ID}
      aria-label={'Payment strikes'}
      className="space-y-4 min-w-0"
    >
      {/* The drawn sub-line. The console's own title band already carries the
          heading, so this is the scope sentence and nothing else. */}
      <p className="max-w-[760px] text-caption text-[var(--appearance-text-secondary)]">
        {STRIKE_SCOPE_NOTE}
      </p>

      {/* THE DRAWN KPI STRIP. Three tiles count the rows this read returned and say
          so; the fourth states the configured threshold the server enforces. */}
      <AdminKpiStrip label={'Payment strike figures for this read'} items={tiles} />

      {/* Live-only status band: one audible line that states what was read, so a
          refresh announces itself instead of silently repainting four tiles. */}
      <div className="r4m-admin-workspace-context" role="status" aria-live="polite">
        <span><strong>{strikes.length}</strong> people with a strike record in this read</span>
        <span>{blocked} blocked from claims</span>
        <span>{visibleRows.length} shown by this card&apos;s filters</span>
        <span>
          {loading
            ? 'Reading the strike list…'
            : readFailed
              ? 'The last read failed; the rows below are the last successful one.'
              : 'The read answered.'}
        </span>
      </div>

      {/* THE DRAWN FILTER CARD. `Export CSV` is absent because no export endpoint
          exists; its slot carries `Clear filters`. `Refresh` re-reads the endpoint. */}
      <div className="r4m-admin-filter-bar">
        <Input
          label={'Search by phone number'}
          id={SEARCH_ID}
          type="text"
          value={search}
          onChange={(event) => changeSearch(event.target.value)}
          placeholder={'Search by phone number'}
        />

        <div className="r4m-admin-chip-row" role="group" aria-label={CHIP_GROUP_LABEL}>
          {STRIKE_CHIPS.map((option) => (
            <button
              key={option.key}
              type="button"
              className="r4m-admin-chip"
              aria-pressed={chip === option.key}
              onClick={() => changeChip(option.key)}
            >
              {option.label}
            </button>
          ))}
        </div>

        <Select
          id={PERIOD_SELECT_ID}
          label={'Period'}
          hint={'Windows the rows by their last strike; it never asks the server again.'}
          value={period}
          onChange={(event) => changePeriod(event.target.value as StrikePeriodKey)}
        >
          {STRIKE_PERIODS.map((option) => (
            <option key={option.key} value={option.key}>{option.label}</option>
          ))}
        </Select>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={clearFilters}
            disabled={!anyFilterActive}
          >
            {'Clear filters'}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={onRefresh}
            loading={loading}
            loadingLabel={'Reading the strike list'}
          >
            {!loading && <RefreshCw size={ICON_SIZE.metadata} aria-hidden="true" />}
            {'Refresh'}
          </Button>
          <p className="text-caption text-[var(--appearance-text-muted)]">
            {STRIKE_FILTER_SCOPE_NOTE}
          </p>
        </div>
      </div>

      {/* A failed read is not "nobody has a strike". When rows are still in hand the
          board marks them stale; when there are none, the failure is stated INSTEAD
          of the empty state, because "no strikes" is a fact only a successful read
          can state. */}
      {readFailed && hasLoadedRows ? (
        <Banner kind="warning">
          {'The last payment-strike read failed. The rows below are from the last successful read and may be out of date.'}
        </Banner>
      ) : null}

      {nothingReadYet ? (
        <div className="space-y-3" aria-busy="true">
          <span className="sr-only">{'Loading the payment strike list…'}</span>
          <Skeleton shape="card" className="w-full" />
          <Skeleton shape="card" className="w-full" />
        </div>
      ) : !hasVisibleRows ? (
        readFailed && !hasLoadedRows ? (
          <Banner kind="error">
            {'The payment strike list could not be read. Nothing on this board says the platform has no strikes - it says the read did not answer.'}
          </Banner>
        ) : (
          <EmptyState
            icon={ShieldCheck}
            title={
              hasLoadedRows
                ? 'No strike records match your filters'
                : 'No active payment strikes recorded on the platform.'
            }
            description={
              hasLoadedRows
                ? 'The read returned rows, but this card\u2019s search, chips and period hide all of them. Clear a filter to widen the list.'
                : 'The read returned no strike record. Nobody is restricted from starting a new claim; refresh once the server has one.'
            }
          />
        )
      ) : (
        <div className="r4m-admin-case-board">
          <AdminPaymentStrikeTable
            rows={pageData.rows}
            regionLabel={'Payment strikes table in this read'}
            selectedId={selection.id}
            onSelect={(row) => setChosenRowKey(strikeRowKey(row))}
            onClear={onClearStrikes}
            clearing={saving}
            emptyMessage={'No loaded strike records on this page.'}
            footer={
              <div className="flex w-full flex-wrap items-center justify-between gap-2">
                <span>{strikeRowWindowText(pageData)}</span>
                <span className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={pageData.page <= 1 || loading}
                    aria-label={'Show the previous page of payment strikes'}
                    onClick={() => setPage((current) => Math.max(1, current - 1))}
                  >
                    {'Previous'}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={pageData.page >= pageData.pageCount || loading}
                    aria-label={'Show the next page of payment strikes'}
                    onClick={() => setPage((current) => Math.min(pageData.pageCount, current + 1))}
                  >
                    {'Next'}
                  </Button>
                </span>
              </div>
            }
          />
          {/* The panel beside the table. Its clear is a callback into the console's
              EXISTING guarded handler - nothing is written from here. */}
          <AdminPaymentStrikeDetail
            row={selection.row}
            saving={saving}
            onClose={() => setChosenRowKey(null)}
            onClear={onClearStrikes}
          />
        </div>
      )}
    </section>
  );
}

