// STEP 6 (GROUP H - item 4, Disputes & Refunds) - the drawn dispute board as ONE
// contained surface: KPI strip, filter card, case table and the case aside.
//
// It replaces the stack of full-width dispute cards the Disputes tab rendered
// inline, exactly as the Claims slice replaced its bare table and the Ledger slice
// replaced its bare transaction table. The container owns nothing but the view
// state an operator drives: which filters are applied, which page is shown and
// which case is open. It makes NO request - the cases arrive from the bulk
// dashboard snapshot its caller already read - and it never writes anything.
//
// The DECISION BLOCK inside the aside is not built here. `renderCaseBody` is
// supplied by the Disputes section of AdminView, which owns `handleResolveDispute`
// (the portalled confirmation dialog, POST /api/admin/disputes/resolve, the
// refund-outcome warnings) and `fetchDisputeEvidence` (the on-demand,
// one-request-per-inspected-case evidence read). This container only decides WHICH
// case they apply to, so no guarded control moves out of the file that guards it.
//
// DRAWN BUT DELIBERATELY NOT BUILT (reported, not silently dropped):
//   - "Export CSV": there is no export endpoint;
//   - the drawn table's REFUND rows and their "Refunding" / "Outcome unknown"
//     chips: refund reconciliation rows come from a SEPARATE, guarded read
//     (GET /api/admin/refund-reconciliation) and carry two financial outcome
//     controls of their own. They keep the card they already have, with its
//     fail-closed empty/error wording, and the strip's "Refunds to reconcile"
//     tile reports that queue's own count;
//   - the drawn "Outcome unknown" tile: every reconciliation row is by definition
//     unknown, so it would repeat the refunds tile. It becomes the count of cases
//     that cannot be adjudicated here.
import React, { useMemo, useState } from 'react';
import DisputesFilters from './DisputesFilters';
import DisputesSummary from './DisputesSummary';
import DisputesTable from './DisputesTable';
import DisputeCaseDetail from './DisputeCaseDetail';
import {
  EMPTY_DISPUTE_FILTERS,
  filterDisputeCases,
  hasActiveDisputeFilters,
  paginateDisputeCases,
  toDisputeCases,
  type DisputeCase,
  type DisputeFilterState,
} from './disputeCases';

export default function DisputesWorkspace({
  disputes,
  refundsToReconcile,
  regionLabel,
  renderCaseBody,
}: {
  /** `dashboardData.disputes` - the rows the dashboard read returned. */
  disputes: unknown;
  /** Loaded refund-reconciliation rows, or null when that read has not succeeded. */
  refundsToReconcile: number | null;
  /** Accessible name for the scrolling region (the drawing's own name). */
  regionLabel: string;
  /** The decision block for the selected case, owned by the calling section. */
  renderCaseBody: (entry: DisputeCase) => React.ReactNode;
}) {
  const [filters, setFilters] = useState<DisputeFilterState>(EMPTY_DISPUTE_FILTERS);
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const cases = useMemo(() => toDisputeCases(disputes), [disputes]);
  const filtered = useMemo(() => filterDisputeCases(cases, filters), [cases, filters]);
  const shown = useMemo(() => paginateDisputeCases(filtered, page), [filtered, page]);

  // Any filter change returns to the first page: page 4 of a narrower list is not
  // a page the operator asked for.
  const applyFilters = (next: DisputeFilterState) => {
    setFilters(next);
    setPage(1);
  };
  const resetFilters = () => {
    setFilters(EMPTY_DISPUTE_FILTERS);
    setPage(1);
  };

  // The open case is resolved from the CURRENT payload, so a refresh that removes
  // it closes the panel instead of showing a dispute the server no longer has.
  const selected =
    selectedId === null ? null : cases.find((entry) => entry.id === selectedId) ?? null;

  return (
    <div className="space-y-4">
      <DisputesSummary cases={cases} refundsToReconcile={refundsToReconcile} />

      <DisputesFilters
        value={filters}
        onChange={applyFilters}
        onReset={resetFilters}
        shown={filtered.length}
        loaded={cases.length}
      />

      <div className="r4m-admin-case-board">
        <DisputesTable
          shown={shown}
          regionLabel={regionLabel}
          selectedId={selectedId}
          onSelect={setSelectedId}
          onPrevious={() => setPage((current) => Math.max(1, current - 1))}
          onNext={() => setPage((current) => Math.min(shown.pageCount, current + 1))}
          emptyMessage={
            hasActiveDisputeFilters(filters)
              ? 'No loaded disputes match the current filters.'
              : 'No ownership disputes have been raised.'
          }
        />

        <DisputeCaseDetail entry={selected} onClose={() => setSelectedId(null)}>
          {selected ? renderCaseBody(selected) : null}
        </DisputeCaseDetail>
      </div>

      <p className="text-caption text-[var(--appearance-text-muted)]">
        {'Opening a case issues no request. A case\u2019s submitted evidence is read only when you press Load evidence, one case at a time.'}
      </p>
    </div>
  );
}
