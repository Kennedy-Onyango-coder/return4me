import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FileSearch, RefreshCw, SearchX } from 'lucide-react';
import Banner from '../../ui/Banner';
import Button from '../../ui/Button';
import EmptyState from '../../ui/EmptyState';
import Skeleton from '../../ui/Skeleton';
import ClaimsFilters, {
  EMPTY_CLAIM_FILTERS,
  hasActiveClaimFilters,
  toApiFilters,
  type ClaimFilterState,
} from './ClaimsFilters';
import ClaimsTable from './ClaimsTable';
import ClaimPagination from './ClaimPagination';
import ClaimDetailPanel from './ClaimDetailPanel';
import {
  ADMIN_CLAIMS_PAGE_SIZE,
  fetchAdminClaimDetail,
  fetchAdminClaimsList,
  AdminClaimsApiError,
} from '../../../services/adminClaimsApi';
import type {
  AdminClaimDetailView,
  AdminClaimListView,
  AdminClaimsPagination,
} from '../../../services/adminClaimsApi';

/**
 * Claims Administration — the container.
 *
 * Owns exactly three things: the applied filters, the current page, and the
 * selected claim. Everything else is delegated to focused components.
 *
 * REQUEST DISCIPLINE
 *   - server-side paging: only one page is ever held in memory
 *   - filters are applied to EVERY page request, so page 2 shows the same set
 *   - changing a filter resets the offset to 0
 *   - free-text search is debounced; discrete selects are not
 *   - no polling, no auto-refresh, no per-row request
 *   - detail is fetched only when a claim is actually opened
 *   - every request is AbortController-guarded AND sequence-guarded, so a slow
 *     response for an abandoned filter can never overwrite a newer one
 *   - nothing is logged
 *
 * READ-ONLY: the only write anywhere in this subtree is the audit event the
 * SERVER emits for a detail read. The UI emits no audit-like event of its own.
 *
 * STEP 4 (GROUP H, item 2 - Claims) ported this screen onto the drawn artboard
 * (design/return4me-design-handoff/reference/jsx/AdminOps--claims.tsx):
 *
 *   - the single page title and sub-copy come from the console's own title band
 *     in AdminView, which is the drawing's one <h1>; the tab therefore no longer
 *     renders a SECOND "Claims Administration" heading underneath it;
 *   - the filters sit in the drawn card (AdminFilterBar) with its quick-filter
 *     chips and Period select, every one of them pressed through parameters this
 *     endpoint already validates;
 *   - the table sits in the drawn card (AdminDataTable), whose footer strip now
 *     carries the row window and the pager;
 *   - the detail panel is the shared drawn drawer (AdminDetailDrawer).
 *
 * DRAWN BUT DELIBERATELY NOT BUILT, because the live console has no source for
 * them and this slice may not invent a request, a control or a figure:
 *
 *   - the KPI strip (CLAIMS / NOT PAID / OPEN DISPUTES / FLAGGED): the list
 *     contract returns one page plus `hasMore` and never a total, so any number
 *     printed here would be invented or would need a new endpoint;
 *   - "Export CSV": there is no export endpoint;
 *   - the drawing's clickable <tr aria-selected> stays the console's real row
 *     button, which is keyboard-reachable and announced;
 *   - the drawn 6-column table stays the console's 9-column one: dropping
 *     Status, Item and Updated would HIDE information, which this slice forbids.
 */
const SEARCH_DEBOUNCE_MS = 350;

export default function ClaimsAdministration({
  token,
  pendingSettlementClaimIds,
  settlementQueueLoaded,
  onOpenSettlement,
}: {
  token: string | null;
  /** ADM-001 — the claims that currently have a Pending Settlements row. */
  pendingSettlementClaimIds?: readonly string[];
  /** ADM-001 — whether the settlement list has actually been loaded (a missing
   *  list is "unknown", never "this claim has no settlement"). */
  settlementQueueLoaded?: boolean;
  /** ADM-001 — navigate to that claim's settlement row in Money → Ledger. */
  onOpenSettlement?: (claimId: string) => void;
}) {
  const [draftFilters, setDraftFilters] = useState<ClaimFilterState>(EMPTY_CLAIM_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState<ClaimFilterState>(EMPTY_CLAIM_FILTERS);
  const [offset, setOffset] = useState(0);
  const [rows, setRows] = useState<AdminClaimListView[]>([]);
  const [pagination, setPagination] = useState<AdminClaimsPagination>({
    limit: ADMIN_CLAIMS_PAGE_SIZE,
    offset: 0,
    hasMore: false,
  });
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  const [selectedClaimId, setSelectedClaimId] = useState<string | null>(null);
  const [detail, setDetail] = useState<AdminClaimDetailView | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  // Sequencing: only the newest request for each surface may commit its result.
  const listRequestId = useRef(0);
  const listAbort = useRef<AbortController | null>(null);
  const detailRequestId = useRef(0);
  const detailAbort = useRef<AbortController | null>(null);

  const loadList = useCallback(
    async (filters: ClaimFilterState, nextOffset: number) => {
      const requestId = ++listRequestId.current;
      listAbort.current?.abort();
      const controller = new AbortController();
      listAbort.current = controller;

      setListLoading(true);
      setListError(null);
      try {
        const page = await fetchAdminClaimsList(token, {
          filters: toApiFilters(filters),
          limit: ADMIN_CLAIMS_PAGE_SIZE,
          offset: nextOffset,
          signal: controller.signal,
        });
        if (requestId !== listRequestId.current) return; // superseded — stay silent
        setRows(page.items);
        setPagination(page.pagination);
      } catch (e: any) {
        if (e instanceof AdminClaimsApiError && e.isAbort) return;
        if (requestId !== listRequestId.current) return;
        setRows([]);
        setListError(
          e instanceof AdminClaimsApiError
            ? e.message
            : 'The claims service could not be reached.',
        );
      } finally {
        if (requestId === listRequestId.current) setListLoading(false);
      }
    },
    [token],
  );

  // Re-fetch whenever the applied filters, the page, or an explicit retry change.
  useEffect(() => {
    loadList(appliedFilters, offset);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [appliedFilters, offset, reloadToken, token]);

  // Debounce only the free-text search; discrete selects apply immediately.
  useEffect(() => {
    if (
      draftFilters.search === appliedFilters.search &&
      draftFilters.searchField === appliedFilters.searchField
    ) {
      return;
    }
    const handle = setTimeout(() => {
      setOffset(0);
      setAppliedFilters((prev) => ({
        ...prev,
        search: draftFilters.search,
        searchField: draftFilters.searchField,
      }));
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(handle);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftFilters.search, draftFilters.searchField]);

  /** A select/date change: apply at once and return to the first page. */
  const applyImmediateFilters = (next: ClaimFilterState) => {
    setDraftFilters(next);
    setOffset(0);
    setAppliedFilters(next);
  };

  const resetFilters = () => {
    setDraftFilters(EMPTY_CLAIM_FILTERS);
    setOffset(0);
    setAppliedFilters(EMPTY_CLAIM_FILTERS);
  };

  // ---- detail -------------------------------------------------------------
  const loadDetail = useCallback(
    async (claimId: string) => {
      const requestId = ++detailRequestId.current;
      detailAbort.current?.abort();
      const controller = new AbortController();
      detailAbort.current = controller;

      setDetailLoading(true);
      setDetailError(null);
      setDetail(null);
      try {
        const claim = await fetchAdminClaimDetail(token, claimId, controller.signal);
        if (requestId !== detailRequestId.current) return;
        setDetail(claim);
      } catch (e: any) {
        if (e instanceof AdminClaimsApiError && e.isAbort) return;
        if (requestId !== detailRequestId.current) return;
        if (e instanceof AdminClaimsApiError && e.kind === 'not_found') {
          setDetailError(
            `Claim ${claimId} could not be found. It may have been removed, or the ID is incorrect.`,
          );
        } else {
          setDetailError(
            e instanceof AdminClaimsApiError
              ? e.message
              : 'The claim details could not be loaded.',
          );
        }
      } finally {
        if (requestId === detailRequestId.current) setDetailLoading(false);
      }
    },
    [token],
  );

  // Detail is fetched only when a claim is opened — never for a whole page.
  useEffect(() => {
    if (selectedClaimId) loadDetail(selectedClaimId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedClaimId, token]);

  // Abort in-flight work when this surface unmounts (e.g. tab change).
  useEffect(
    () => () => {
      listAbort.current?.abort();
      detailAbort.current?.abort();
    },
    [],
  );

  const filtersActive = hasActiveClaimFilters(appliedFilters);

  return (
    <div className="space-y-4">
      <ClaimsFilters
        value={draftFilters}
        onChange={applyImmediateFilters}
        onReset={resetFilters}
        disabled={listLoading}
      />

      {listError && (
        <Banner kind="error">
          <span className="flex flex-wrap items-center justify-between gap-2">
            <span>{listError}</span>
            <Button variant="outline" size="sm" onClick={() => setReloadToken((n) => n + 1)}>
              <RefreshCw size={14} aria-hidden="true" />
              {'Retry'}
            </Button>
          </span>
        </Banner>
      )}

      <ListBody
        loading={listLoading}
        error={listError}
        rows={rows}
        filtersActive={filtersActive}
        selectedClaimId={selectedClaimId}
        onSelect={setSelectedClaimId}
        onResetFilters={resetFilters}
        footer={
          <ClaimPagination
            offset={pagination.offset}
            limit={pagination.limit}
            shown={rows.length}
            hasMore={pagination.hasMore}
            loading={listLoading}
            onPrevious={() => setOffset((o) => Math.max(0, o - ADMIN_CLAIMS_PAGE_SIZE))}
            onNext={() => setOffset((o) => o + ADMIN_CLAIMS_PAGE_SIZE)}
          />
        }
      />

      <p className="text-caption text-[var(--appearance-text-muted)]">
        {'Opening a claim records a server-side audit event against your admin account.'}
      </p>

      <ClaimDetailPanel
        claimId={selectedClaimId}
        claim={detail}
        loading={detailLoading}
        error={detailError}
        onClose={() => setSelectedClaimId(null)}
        onRetry={() => selectedClaimId && loadDetail(selectedClaimId)}
        onOpenClaim={setSelectedClaimId}
        settlementRowState={
          settlementQueueLoaded
            ? (pendingSettlementClaimIds ?? []).includes(selectedClaimId ?? '')
              ? 'available'
              : 'not_listed'
            : 'unknown'
        }
        onOpenSettlement={onOpenSettlement}
      />
    </div>
  );
}
/**
 * Loading / empty / error / table — one place, so the three states cannot drift
 * apart between surfaces.
 */
function ListBody({
  loading,
  error,
  rows,
  filtersActive,
  selectedClaimId,
  onSelect,
  onResetFilters,
  footer,
}: {
  loading: boolean;
  error: string | null;
  rows: AdminClaimListView[];
  filtersActive: boolean;
  selectedClaimId: string | null;
  onSelect: (claimId: string) => void;
  onResetFilters: () => void;
  /** STEP 4 - the drawn card's footer strip (row window + pager). */
  footer?: React.ReactNode;
}) {
  if (loading) {
    return (
      <div
        className="min-w-0 rounded-panel border border-[var(--appearance-border)] bg-[var(--appearance-surface)] p-4 space-y-3"
        role="status"
        aria-live="polite"
      >
        <span className="sr-only">{'Loading claims…'}</span>
        <Skeleton shape="rect" />
        <Skeleton shape="rect" />
        <Skeleton shape="rect" />
        <Skeleton shape="rect" className="w-3/4" />
      </div>
    );
  }

  if (error) {
    return (
      <EmptyState
        icon={FileSearch}
        title={'Claims could not be loaded'}
        description={
          'The claims service did not respond. Use "Retry" above — nothing was changed.'
        }
      />
    );
  }

  if (rows.length === 0) {
    return filtersActive ? (
      <EmptyState
        icon={SearchX}
        title={'No claims match your filters'}
        description={
          'No claims match the current search or filters. Adjust them and try again.'
        }
        action={
          <Button variant="outline" size="sm" onClick={onResetFilters}>
            {'Clear filters'}
          </Button>
        }
      />
    ) : (
      <EmptyState
        icon={FileSearch}
        title={'No claims yet'}
        description={
          'No claims have been submitted to the platform yet.'
        }
      />
    );
  }

  return (
    <ClaimsTable
      rows={rows}
      selectedClaimId={selectedClaimId}
      onSelect={onSelect}
      disabled={false}
      footer={footer}
    />
  );
}


