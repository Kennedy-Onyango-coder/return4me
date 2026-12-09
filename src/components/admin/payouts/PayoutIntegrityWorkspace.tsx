// STEP 7 (GROUP H - item 5, Payout Integrity) - the drawn payout board as ONE
// contained surface: KPI strip, filter card, hub table and the hub aside.
//
// It replaces the bare table the Payout Integrity section rendered inline, exactly
// as the Claims slice replaced its bare table and the Disputes slice replaced its
// stack of cards. The container owns nothing but the view state an operator drives:
// which filters are applied, which page is shown and which hub is open. It makes
// NO request - the hub rows arrive from the bulk dashboard snapshot its caller
// already read - and it writes nothing.
//
// The two other queues on the drawn board are NOT folded in here (see the header
// of ./payoutIntegrityBoard.ts): payout reconciliation keeps its guarded disclosure
// and destination changes keep their own panel, both rendered by the calling
// section below this container. Their money controls stay in the file that guards
// them.
import React, { useMemo, useState } from 'react';
import Button from '../../ui/Button';
import PayoutIntegrityFilters from './PayoutIntegrityFilters';
import PayoutIntegrityHubDetail from './PayoutIntegrityHubDetail';
import PayoutIntegrityHubsTable from './PayoutIntegrityHubsTable';
import PayoutIntegritySummary from './PayoutIntegritySummary';
import {
  EMPTY_PAYOUT_INTEGRITY_FILTERS,
  filterPayoutIntegrityRows,
  hasActivePayoutIntegrityFilters,
  paginatePayoutIntegrityRows,
  payoutIntegrityRowWindowText,
  type PayoutIntegrityFilterState,
} from './payoutIntegrityBoard';
import type {
  PayoutIntegrityHubRow,
  PayoutIntegritySourceState,
  PayoutIntegritySummary as PayoutIntegritySummaryCounts,
} from './payoutIntegrityPresentation';

export default function PayoutIntegrityWorkspace({
  rows,
  source,
  summary,
  sentence,
  policyNote,
  unresolvedPayoutsCount,
  regionLabel,
}: {
  /** The hub rows the dashboard read returned, already mapped. */
  rows: readonly PayoutIntegrityHubRow[];
  /** Whether that payload carried a readable hub list at all. */
  source: PayoutIntegritySourceState;
  /** `summarizePayoutIntegrity(rows)` - the same counts the sentence prints. */
  summary: PayoutIntegritySummaryCounts;
  /** The section's own statement about the list's state (F3). */
  sentence: string;
  /** The launch-policy sentence the section already printed; '' for none. */
  policyNote?: string;
  /** `dashboardData.stats.unresolvedPayoutsCount` - the server's own figure. */
  unresolvedPayoutsCount: unknown;
  /** Accessible name for the scrolling region (the drawing's own name). */
  regionLabel: string;
}) {
  const [filters, setFilters] = useState<PayoutIntegrityFilterState>(EMPTY_PAYOUT_INTEGRITY_FILTERS);
  const [page, setPage] = useState(1);
  const [selectedRow, setSelectedRow] = useState<PayoutIntegrityHubRow | null>(null);

  const filtered = useMemo(() => filterPayoutIntegrityRows(rows, filters), [rows, filters]);
  const shown = useMemo(() => paginatePayoutIntegrityRows(filtered, page), [filtered, page]);

  // Any filter change returns to the first page: page 4 of a narrower list is not a
  // page the operator asked for.
  const applyFilters = (next: PayoutIntegrityFilterState) => {
    setFilters(next);
    setPage(1);
  };
  const resetFilters = () => {
    setFilters(EMPTY_PAYOUT_INTEGRITY_FILTERS);
    setPage(1);
  };

  // The open hub is resolved against the CURRENT rows (by identity - the rows are
  // memoised per payload), so a refresh that drops a hub closes the panel instead
  // of describing a hub the server no longer returned.
  const selected = selectedRow !== null && rows.includes(selectedRow) ? selectedRow : null;

  return (
    <div className="space-y-4">
      <PayoutIntegritySummary
        summary={summary}
        source={source}
        unresolvedPayoutsCount={unresolvedPayoutsCount}
      />

      <PayoutIntegrityFilters
        value={filters}
        onChange={applyFilters}
        onReset={resetFilters}
        shown={filtered.length}
        loaded={rows.length}
        source={source}
      />

      <div className="r4m-admin-case-board">
        <PayoutIntegrityHubsTable
          rows={shown.rows}
          regionLabel={regionLabel}
          selected={selected}
          onSelect={setSelectedRow}
          footer={
            <div className="flex w-full flex-wrap items-center justify-between gap-2">
              <span>{payoutIntegrityRowWindowText(shown)}</span>
              <span className="flex flex-wrap items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                  disabled={shown.page <= 1}
                  aria-label={'Show the previous page of hubs'}
                >
                  {'Previous'}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((current) => Math.min(shown.pageCount, current + 1))}
                  disabled={shown.page >= shown.pageCount}
                  aria-label={'Show the next page of hubs'}
                >
                  {'Next'}
                </Button>
              </span>
            </div>
          }
          emptyMessage={
            hasActivePayoutIntegrityFilters(filters)
              ? 'No loaded hubs match the current filters.'
              : 'This dashboard read returned no hubs to state a verdict for.'
          }
        />

        <PayoutIntegrityHubDetail row={selected} onClose={() => setSelectedRow(null)} />
      </div>

      <p className="text-caption text-[var(--appearance-text-muted)]">{sentence}</p>

      {policyNote ? (
        <p className="text-caption text-[var(--appearance-text-muted)]">{policyNote}</p>
      ) : null}
    </div>
  );
}
