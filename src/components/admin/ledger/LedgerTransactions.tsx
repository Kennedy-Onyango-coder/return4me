// STEP 5 (GROUP H - item 3, Ledger) - the drawn transactions card as ONE
// contained surface: filter card, table card, pager and detail drawer.
//
// It replaces the bare table the ledger tab rendered inline, exactly as the
// Claims slice replaced its bare table with `ClaimsAdministration` + `ClaimsTable`
// + `ClaimsFilters` + `ClaimDetailPanel`. The container owns nothing but the
// view state an operator drives: which filters are applied, which page is shown,
// and which row is open. It makes NO request - the rows arrive from the bulk
// dashboard snapshot its caller already read - and it never writes anything.
//
// Every displayed figure is either a row field the server published or one of the
// tested presentation helpers. There is no total here, because the payload has
// no total; the footer states the row window over the rows actually loaded.
//
// DRAWN BUT DELIBERATELY NOT BUILT (reported, not silently dropped):
//   - "Export CSV": there is no export endpoint;
//   - the drawn 6-column settlement table that mixes settlements and
//     transactions: the live console renders settlements as their own card with
//     the real approval/payout guards, and moving those money controls into a
//     drawer would move them away from the guards this slice may not touch;
//   - the drawn PLATFORM SHARE HELD money tile: nothing in the payload states a
//     held total, and the browser may not sum one.
import React, { useMemo, useState } from 'react';
import LedgerFilters from './LedgerFilters';
import LedgerTable from './LedgerTable';
import LedgerEntryDetail from './LedgerEntryDetail';
import {
  EMPTY_LEDGER_FILTERS,
  filterLedgerRows,
  hasActiveLedgerFilters,
  paginateLedgerRows,
  type LedgerFilterState,
  type LedgerRow,
} from './ledgerTransactionFilters';

export default function LedgerTransactions({
  rows,
  regionLabel,
}: {
  /** `dashboardData.ledger` - the rows the dashboard read returned. */
  rows: readonly LedgerRow[] | null | undefined;
  /** Accessible name for the scrolling region (the drawing's own name). */
  regionLabel: string;
}) {
  const [filters, setFilters] = useState<LedgerFilterState>(EMPTY_LEDGER_FILTERS);
  const [page, setPage] = useState(1);
  const [selectedReference, setSelectedReference] = useState<string | null>(null);

  const loaded = useMemo<LedgerRow[]>(() => (Array.isArray(rows) ? rows : []), [rows]);
  const filtered = useMemo(() => filterLedgerRows(loaded, filters), [loaded, filters]);
  const shown = useMemo(() => paginateLedgerRows(filtered, page), [filtered, page]);

  // Any filter change returns to the first page: page 4 of a narrower list is not
  // a page the operator asked for.
  const applyFilters = (next: LedgerFilterState) => {
    setFilters(next);
    setPage(1);
  };
  const resetFilters = () => {
    setFilters(EMPTY_LEDGER_FILTERS);
    setPage(1);
  };

  // The open row is resolved from the CURRENT payload, so a refresh that removes
  // it closes the drawer instead of showing a record the server no longer has.
  const selectedEntry =
    selectedReference === null
      ? null
      : loaded.find((entry) => String(entry.id) === selectedReference) ?? null;

  return (
    <div className="space-y-4">
      <LedgerFilters
        value={filters}
        onChange={applyFilters}
        onReset={resetFilters}
        shown={filtered.length}
        loaded={loaded.length}
      />

      <LedgerTable
        shown={shown}
        regionLabel={regionLabel}
        selectedReference={selectedReference}
        onSelect={setSelectedReference}
        onPrevious={() => setPage((current) => Math.max(1, current - 1))}
        onNext={() => setPage((current) => Math.min(shown.pageCount, current + 1))}
        emptyMessage={
          hasActiveLedgerFilters(filters)
            ? 'No loaded transactions match the current filters.'
            : 'No ledger transactions have been recorded yet.'
        }
      />

      <p className="text-caption text-[var(--appearance-text-muted)]">
        {'Opening a ledger entry reads the dashboard snapshot this page already holds â€” it issues no request and changes nothing.'}
      </p>

      <LedgerEntryDetail entry={selectedEntry} onClose={() => setSelectedReference(null)} />
    </div>
  );
}
