import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FileSearch, RefreshCw, SearchX } from 'lucide-react';
import Badge from '../../ui/Badge';
import Banner from '../../ui/Banner';
import Button from '../../ui/Button';
import EmptyState from '../../ui/EmptyState';
import SectionHeading from '../../ui/SectionHeading';
import Skeleton from '../../ui/Skeleton';
import Modal from '../../ui/Modal';
import Textarea from '../../ui/Textarea';
import { getLostReportItemNameDisplay, getLostReportStatusDisplay } from '../../../config/lostReportPresentation';
// PHASE 16.1 (GEO-16-04): the county filter's 47 options come from the ONE
// canonical county source. This component keeps no county list of its own.
import { countiesByUxGroup } from '../../../config/kenyaCounties';
import {
  ADMIN_LOST_REPORTS_PAGE_SIZE,
  AdminLostReportsApiError,
  fetchAdminLostReports,
  type AdminLostReportListView,
  type AdminLostReportsPagination,
} from '../../../services/adminLostReportsApi';
// PHASE 16.1 (BATCH 1) — CLASSIFICATION IS A WRITE, so it goes through its own
// client. services/adminLostReportsApi.ts is GET-only by contract (and a test
// enforces that), so the mutation lives beside it rather than inside it.
import {
  AdminLostReportClassifyApiError,
  classifyLostReport,
  unclassifyLostReport,
} from '../../../services/adminLostReportClassificationApi';

// =============================================================================
// PHASE 11A — LOST REPORTS (ADMIN CONSOLE SECTION)
// =============================================================================
// Operational Admin surface for customer lost reports: bounded reads,
// category classification, narrow item-name/coarse-location corrections and
// controlled withdrawal of unmatched active reports. Private document hashes,
// customer identity and closed/matched cases remain outside this surface.
//
// REQUEST DISCIPLINE (mirrors the Claims Administration container)
//   - server-side paging: only one bounded page is ever held in memory;
//   - one request per (page, retry), no polling and no per-row request;
//   - AbortController AND a sequence guard, so a slow response for an abandoned
//     page can never overwrite a newer one;
//   - nothing is logged.
//
// PRIVACY
//   The rows come from the admin-safe DTO, which has no `document_number_hash`
//   and no `customer_id`. Every cell below is written out field by field — the
//   table never spreads a row and never renders raw JSON, so a field added to
//   the API in future cannot appear on screen by accident.

function formatDateTime(value: string | null): string {
  if (!value) return '';
  const d = new Date(value);
  if (isNaN(d.getTime())) return '';
  return d.toLocaleString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

/** "12 Feb 2026, 14:30 — 12 Feb 2026, 17:05", collapsing an identical pair. */
function formatWindow(from: string | null, to: string | null): string {
  const a = formatDateTime(from);
  const b = formatDateTime(to);
  if (!a) return '';
  return b && b !== a ? `${a} — ${b}` : a;
}

/** The 47 canonical counties, grouped for display. Read once — the dataset is static. */
const COUNTY_GROUPS = countiesByUxGroup();

export default function LostReportsAdministration({ token }: {  token: string | null }) {



  const [rows, setRows] = useState<AdminLostReportListView[]>([]);
  const [pagination, setPagination] = useState<AdminLostReportsPagination>({
    limit: ADMIN_LOST_REPORTS_PAGE_SIZE,
    offset: 0,
    hasMore: false,
  });
  const [offset, setOffset] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [categories, setCategories] = useState<any[]>([]);
  // PHASE 16.1 (GEO-16-04): the canonical county filter. '' means "All
  // Counties" — the parameter is then omitted from the request entirely.
  const [county, setCounty] = useState<string>('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<'all' | 'active' | 'withdrawn'>('all');
  const [archive, setArchive] = useState<'active' | 'archived' | 'all'>('active');

  // PHASE 16.1 (BATCH 1) — show ONLY reports that carry no category yet. It
  // composes with the county filter in the SAME request, so "unclassified
  // reports in Mombasa" is one bounded page query.
  const [unclassifiedOnly, setUnclassifiedOnly] = useState(false);

  // The row currently being classified, or null. This is the duplicate-submit
  // guard: while one classification is in flight every control on THAT row is
  // disabled, and a second click for the same row is dropped before it can
  // become a second request. Other rows stay usable, so the console is not
  // frozen by one slow save.
  const [classifyingId, setClassifyingId] = useState<string | null>(null);
  // Failure and success feedback for the classification action. Deliberately
  // separate from the LIST `error` above: a refused classification must not look
  // like "the list failed to load", and it must not blank the table the operator
  // is working in.
  const [classifyError, setClassifyError] = useState<string | null>(null);
  const [classifyNotice, setClassifyNotice] = useState<string | null>(null);
  const [withdrawingId, setWithdrawingId] = useState<string | null>(null);
  const [archivingId, setArchivingId] = useState<string | null>(null);
  const [restoringId, setRestoringId] = useState<string | null>(null);
  const [archiveError, setArchiveError] = useState<string | null>(null);
  const [archiveNotice, setArchiveNotice] = useState<string | null>(null);
  const [withdrawError, setWithdrawError] = useState<string | null>(null);
  const [withdrawNotice, setWithdrawNotice] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editError, setEditError] = useState<string | null>(null);
  const [editNotice, setEditNotice] = useState<string | null>(null);

  // Only the newest request may commit its result.
  const requestId = useRef(0);
  const abortRef = useRef<AbortController | null>(null);

  const load = useCallback(
    async (nextOffset: number) => {
      const id = ++requestId.current;
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setLoading(true);
      setError(null);
      try {
        const page = await fetchAdminLostReports(token, {
          limit: ADMIN_LOST_REPORTS_PAGE_SIZE,
          offset: nextOffset,
          // '' (All Counties) is passed through as null so no county parameter
          // is sent at all — the pre-16.1 request shape.
          county: county || null,
          // PHASE 16.1 (BATCH 1) — omitted entirely when false, so the default
          // request stays byte-identical to the pre-Batch-1 one.
          unclassifiedOnly,
          search,
          status,
          archive,
          signal: controller.signal,
        });
        if (id !== requestId.current) return; // superseded — stay silent
        setRows(page.items);
        setPagination(page.pagination);
      } catch (e: any) {
        if (e instanceof AdminLostReportsApiError && e.isAbort) return;
        if (id !== requestId.current) return;
        setRows([]);
        setError(
          e instanceof AdminLostReportsApiError
            ? e.message
            : 'The lost-report service could not be reached.',
        );
      } finally {
        if (id === requestId.current) setLoading(false);
      }
    },
    [token, county, unclassifiedOnly, search, status, archive],
  );

  useEffect(() => {
    load(offset);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [offset, reloadToken, token, county, search, status, archive]);

  /**
   * PHASE 16.1 (GEO-16-04): changing the county is a change of RESULT SET, so
   * the view returns to the first page before reloading. Clearing the filter
   * ('') restores the unfiltered list. Both paths go through the effect above —
   * there is no second fetch path to drift.
   */
  const handleCountyChange = (value: string) => {
    setCounty(value);
    setOffset(0);
  };

  /**
   * PHASE 16.1 (BATCH 1) — toggling the unclassified-only filter.
   *
   * Same change-of-result-set rule as the county filter: return to the first
   * page. `setOffset(0)` alone is a no-op when the view is already on page one,
   * so `reloadToken` is bumped explicitly — that is what re-runs the ONE load
   * effect (which also watches the independent search and status filters)
   * re-runs the ONE load path. The unclassified flag itself is still refreshed
   * through reloadToken to preserve the established request lifecycle and avoid
   * a second fetch path).
   */
  const handleUnclassifiedChange = (next: boolean) => {
    setUnclassifiedOnly(next);
    setOffset(0);
    setReloadToken((n) => n + 1);
  };

  /**
   * PHASE 16.1 (BATCH 1) — classify, reclassify, or clear one report's category.
   *
   * `categoryId === null` is the deliberate "return to unclassified" action and
   * is routed through `unclassifyLostReport()`, the only function that ever sends
   * `null`. A real id is routed through `classifyLostReport()`, which refuses a
   * blank value locally rather than letting an empty field clear a category by
   * accident.
   *
   * REQUEST LIFECYCLE
   *   - `classifyingId` is set BEFORE the first await and cleared in `finally`,
   *     so a second click for the same row is dropped here (and every control on
   *     that row is disabled) — no duplicate submission and no double-apply;
   *   - the row is updated from what the SERVER confirmed (`result.categoryId`),
   *     never from what was requested, so the table cannot show a classification
   *     the database did not take;
   *   - the list is then refreshed from the server, because classification also
   *     changes `possible_match_count` (matching only runs once a category
   *     exists) and, with the unclassified filter on, removes the row from the
   *     current result set;
   *   - a failure is shown in its own banner and changes nothing else. An aborted
   *     request stays silent, as everywhere else in this console.
   */
  const handleClassify = async (reportId: string, categoryId: string | null) => {
    if (classifyingId) return;
    setClassifyError(null);
    setClassifyNotice(null);
    setClassifyingId(reportId);
    try {
      const result = categoryId
        ? await classifyLostReport(token, reportId, categoryId)
        : await unclassifyLostReport(token, reportId);

      setRows((previous) =>
        previous.map((row) => (row.id === reportId ? { ...row, category_id: result.categoryId } : row)),
      );
      setClassifyNotice(
        result.categoryId
          ? `Report ${reportId} is now classified.`
          : `Report ${reportId} is now unclassified.`,
      );
      setReloadToken((n) => n + 1);
    } catch (e: any) {
      if (e instanceof AdminLostReportClassifyApiError) {
        if (!e.isAbort) setClassifyError(e.message);
      } else {
        setClassifyError('The classification could not be saved. Please try again.');
      }
    } finally {
      setClassifyingId(null);
    }
  };

  const handleWithdraw = async (reportId: string, reason: string) => {
    if (!token) {
      setWithdrawError('An active Admin session is required.');
      return;
    }
    setWithdrawingId(reportId);
    setWithdrawError(null);
    setWithdrawNotice(null);
    try {
      const response = await fetch(`/api/admin/lost-reports/${encodeURIComponent(reportId)}/withdraw`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ reason }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.error || 'The lost report could not be withdrawn.');
      setWithdrawNotice(data.message || `Report ${reportId} removed from active matching.`);
      setReloadToken((n) => n + 1);
    } catch (e: any) {
      setWithdrawError(e?.message || 'The lost report could not be withdrawn.');
    } finally {
      setWithdrawingId(null);
    }
  };

  const handleArchive = async (reportId: string, reason: string) => {
    if (!token) { setArchiveError('An active Admin session is required.'); return; }
    setArchivingId(reportId); setArchiveError(null); setArchiveNotice(null);
    try {
      const response = await fetch(`/api/admin/lost-reports/${encodeURIComponent(reportId)}/archive`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ reason }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.error || 'The Lost Report could not be archived.');
      setArchiveNotice(data.message || `Report ${reportId} archived from Admin operational views.`);
      setReloadToken((n) => n + 1);
    } catch (e: any) {
      setArchiveError(e?.message || 'The Lost Report could not be archived.');
    } finally {
      setArchivingId(null);
    }
  };

  const handleRestore = async (reportId: string, reason: string) => {
    if (!token) { setArchiveError('An active Admin session is required.'); return; }
    setRestoringId(reportId); setArchiveError(null); setArchiveNotice(null);
    try {
      const response = await fetch(`/api/admin/lost-reports/${encodeURIComponent(reportId)}/restore`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ reason }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.error || 'The Lost Report could not be restored.');
      setArchiveNotice(data.message || `Report ${reportId} restored to Admin operational views.`);
      setReloadToken((n) => n + 1);
    } catch (e: any) {
      setArchiveError(e?.message || 'The Lost Report could not be restored.');
    } finally {
      setRestoringId(null);
    }
  };

  const handleEdit = async (
    reportId: string,
    updates: { item_name?: string; location_area?: string; location_landmark?: string | null },
    reason: string,
  ) => {
    if (!token) {
      setEditError('An active Admin session is required.');
      return;
    }
    setEditingId(reportId);
    setEditError(null);
    setEditNotice(null);
    try {
      const response = await fetch(`/api/admin/lost-reports/${encodeURIComponent(reportId)}/edit`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ ...updates, reason }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.error || 'The lost report could not be updated.');
      setEditNotice(data.message || `Report ${reportId} updated.`);
      setReloadToken((n) => n + 1);
    } catch (e: any) {
      setEditError(e?.message || 'The lost report could not be updated.');
    } finally {
      setEditingId(null);
    }
  };

  // Category names are cosmetic here (the raw category id is shown otherwise),
  // so a failure is silently tolerated — exactly as the customer section does.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/categories');
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled && Array.isArray(data)) setCategories(data);
      } catch {
        // Category names are optional decoration in this table.
      }
    })();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => () => abortRef.current?.abort(), []);

  const categoryName = (categoryId: string): string => {
    const match = categories.find((c) => c && c.id === categoryId);
    if (!match) return categoryId;
    return (match.name_en) || match.name_en || categoryId;
  };

  const thClass = 'px-3 py-2.5 text-left text-caption font-extrabold uppercase tracking-wider text-brand-muted-text whitespace-nowrap';
  const tdClass = 'px-3 py-3 align-top text-xs text-stone-700';

  // PHASE 16.1 (BATCH 1) — the empty state has to describe the filter that is
  // actually applied. "No lost reports yet" would be a lie while an
  // unclassified-only filter is hiding classified ones.
  const emptyTitle = unclassifiedOnly
    ? (county ? 'No unclassified reports in this county' : 'No unclassified reports')
    : (county ? 'No lost reports in this county' : 'No lost reports yet');
  const emptyDescription = unclassifiedOnly
    ? (county
        ? `Every report in ${county} has a category. Clear the unclassified filter to see them all.`
        : 'Every lost report has a category. Clear the unclassified filter to see them all.')
    : (county
        ? `Nothing has been reported in ${county}. Choose "All Counties" to see every report.`
        : 'When a customer reports something lost, it appears here with its county, area and any possible matches.');

  return (
    <div className="r4m-admin-recovery-workspace r4m-admin-recovery-workspace--lost-reports space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <SectionHeading
          eyebrow={'Operations'}
          title={'Lost Reports'}
          description={'Customer lost reports, newest first. Classify reports and withdraw unmatched active test or duplicate reports with an audited reason; matched and closed cases stay protected.'}
        />
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setReloadToken((n) => n + 1)}
          loading={loading}
          aria-label={'Refresh lost reports'}
        >
          <RefreshCw size={14} />
        </Button>
      </div>

      <div className="r4m-admin-workspace-context" role="status" aria-live="polite">
        <span><strong>{rows.length}</strong> report(s) in the current server page</span>
        <span>{pagination.hasMore ? 'More matching reports are available on the next page.' : offset > 0 ? 'End of the matching result set.' : 'This is the complete matching result set.'}</span>
        {unclassifiedOnly && <span>Showing unclassified reports only</span>}
      </div>

      {/* PHASE 16.1 (GEO-16-04) — CANONICAL COUNTY FILTER.
          A select, not free text, over the ONE canonical 47-county dataset
          (config/kenyaCounties.ts): the admin value must be exactly the value
          stored in `lost_reports.county`, and the server re-validates it with
          resolveCountyName() regardless of what this control sends. */}
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor="admin-lost-search" className="text-caption font-extrabold uppercase tracking-wider text-[var(--appearance-text-muted)]">
          {'Search'}
        </label>
        <input
          id="admin-lost-search"
          type="search"
          value={search}
          maxLength={80}
          onChange={(e) => { setSearch(e.target.value); setOffset(0); }}
          placeholder="Report reference or item name"
          className="h-11 min-w-[220px] max-w-full rounded-standard border border-[var(--appearance-border)] bg-[var(--appearance-surface)] px-3 text-body text-[var(--appearance-text-primary)]"
        />
        <label htmlFor="admin-lost-status" className="text-caption font-extrabold uppercase tracking-wider text-[var(--appearance-text-muted)]">
          {'Status'}
        </label>
        <select
          id="admin-lost-status"
          value={status}
          onChange={(e) => { setStatus(e.target.value as 'all' | 'active' | 'withdrawn'); setOffset(0); }}
          className="h-11 min-w-0 max-w-full rounded-standard border border-[var(--appearance-border)] bg-[var(--appearance-surface)] px-3 text-body text-[var(--appearance-text-primary)]"
        >
          <option value="all">All reports</option>
          <option value="active">Active</option>
          <option value="withdrawn">Withdrawn</option>
        </select>
        <label htmlFor="admin-lost-archive" className="text-caption font-extrabold uppercase tracking-wider text-[var(--appearance-text-muted)]">
          {'Archive'}
        </label>
        <select
          id="admin-lost-archive"
          value={archive}
          onChange={(e) => { setArchive(e.target.value as 'active' | 'archived' | 'all'); setOffset(0); }}
          className="h-11 min-w-0 max-w-full rounded-standard border border-[var(--appearance-border)] bg-[var(--appearance-surface)] px-3 text-body text-[var(--appearance-text-primary)]"
        >
          <option value="active">Operational reports</option>
          <option value="archived">Archived</option>
          <option value="all">All reports</option>
        </select>
        <label htmlFor="admin-lost-county" className="text-caption font-extrabold uppercase tracking-wider text-[var(--appearance-text-muted)]">
          {'County'}
        </label>
        <select
          id="admin-lost-county"
          value={county}
          onChange={(e) => handleCountyChange(e.target.value)}
          className="h-11 min-w-0 max-w-full rounded-standard border border-[var(--appearance-border)] bg-[var(--appearance-surface)] px-3 text-body text-[var(--appearance-text-primary)] transition-colors focus:border-[var(--appearance-focus)]"
        >
          <option value="">{'All Counties'}</option>
          {COUNTY_GROUPS.map((group) => (
            <optgroup key={group.group} label={group.group}>
              {group.counties.map((c) => (
                <option key={c.code} value={c.name}>
                  {c.name}
                </option>
              ))}
            </optgroup>
          ))}
        </select>

        {/* PHASE 16.1 (BATCH 1) — UNCLASSIFIED-ONLY FILTER.
            A checkbox, not a second select: the question is binary ("only
            uncategorised reports?"), and it composes with the county select
            beside it in the same request. */}
        <label
          htmlFor="admin-lost-unclassified"
          className="ml-1 inline-flex items-center gap-2 text-body text-[var(--appearance-text-primary)]"
        >
          <input
            id="admin-lost-unclassified"
            type="checkbox"
            checked={unclassifiedOnly}
            onChange={(e) => handleUnclassifiedChange(e.target.checked)}
            className="h-4 w-4 rounded border-[var(--appearance-border)]"
          />
          {'Unclassified only'}
        </label>
      </div>

      {error && <Banner kind="error">{error}</Banner>}

      {/* PHASE 16.1 (BATCH 1) — classification feedback, kept separate from the
          list error above: a refused reclassification must not look like a
          failed page load, and it must not blank the table. */}
      {classifyError && <Banner kind="error">{classifyError}</Banner>}
      {editError && <Banner kind="error">{editError}</Banner>}
      {editNotice && <p role="status" aria-live="polite" className="text-small font-semibold text-[var(--appearance-text-primary)]">{editNotice}</p>}
      {withdrawError && <Banner kind="error">{withdrawError}</Banner>}
      {archiveError && <Banner kind="error">{archiveError}</Banner>}
      {archiveNotice && <p role="status" aria-live="polite" className="text-small font-semibold text-[var(--appearance-text-primary)]">{archiveNotice}</p>}
      {withdrawNotice && <p role="status" aria-live="polite" className="text-small font-semibold text-[var(--appearance-text-primary)]">{withdrawNotice}</p>}
      {classifyNotice && (
        <p role="status" aria-live="polite" className="text-small font-semibold text-[var(--appearance-text-primary)]">
          {classifyNotice}
        </p>
      )}

      {loading ? (
        <div className="space-y-3" aria-busy="true">
          <span className="sr-only">{'Loading lost reports…'}</span>
          <Skeleton shape="card" className="w-full" />
          <Skeleton shape="card" className="w-full" />
        </div>
      ) : error ? (
        <div
          role="status"
          aria-live="polite"
          className="rounded-xl border border-[var(--appearance-border)] bg-[var(--appearance-surface)] p-4 text-caption text-[var(--appearance-text-muted)]"
        >
          {'The lost-report list is unavailable because the latest read failed. Refresh to try again.'}
        </div>
      ) : rows.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title={emptyTitle}
          description={emptyDescription}
        />
      ) : (
        <ReportsTable
          rows={rows}
          categoryName={categoryName}
          categories={categories}
          classifyingId={classifyingId}
          onClassify={handleClassify}
          onWithdraw={handleWithdraw}
          withdrawingId={withdrawingId}
          onArchive={handleArchive}
          archivingId={archivingId}
          onRestore={handleRestore}
          restoringId={restoringId}
          onEdit={handleEdit}
          editingId={editingId}
          thClass={thClass}
          tdClass={tdClass}
        />
      )}

      {!loading && rows.length > 0 && (offset > 0 || pagination.hasMore) && (
        <div className="flex items-center justify-between gap-3">
          <Button
            variant="secondary"
            size="sm"
            disabled={offset === 0 || loading}
            onClick={() => setOffset((n) => Math.max(0, n - pagination.limit))}
          >
            {'Previous'}
          </Button>
          <span className="text-xs font-bold text-stone-500">
            {`Showing ${rows.length} report(s)`}
          </span>
          <Button
            variant="secondary"
            size="sm"
            disabled={!pagination.hasMore || loading}
            onClick={() => setOffset((n) => n + pagination.limit)}
          >
            {'Next'}
          </Button>
        </div>
      )}
    </div>
  );
}

/**
 * The table itself, extracted so the container stays readable.
 *
 * EVERY CELL IS WRITTEN OUT EXPLICITLY. There is no `{report}`, no spread and
 * no JSON dump anywhere in this file, so a field added to the API cannot reach
 * the screen without someone deliberately adding a column for it.
 */
function ReportsTable({
  rows, categoryName, categories, classifyingId, onClassify, onWithdraw, withdrawingId, onArchive, archivingId, onRestore, restoringId, onEdit, editingId, thClass, tdClass,
}: {
  rows: AdminLostReportListView[];
  categoryName: (id: string) => string;
  /** The live category list, for the classify control's options. */
  categories: any[];
  /** The report whose classification is in flight, or null. */
  classifyingId: string | null;
  /** Classify to an id, or clear to null (return to unclassified). */
  onClassify: (reportId: string, categoryId: string | null) => void;
  onWithdraw: (reportId: string, reason: string) => void;
  withdrawingId: string | null;
  onArchive: (reportId: string, reason: string) => void;
  archivingId: string | null;
  onRestore: (reportId: string, reason: string) => void;
  restoringId: string | null;
  onEdit: (reportId: string, updates: { item_name?: string; location_area?: string; location_landmark?: string | null }, reason: string) => void;
  editingId: string | null;
  thClass: string;
  tdClass: string;
}) {


  return (
    <div className="bg-[var(--appearance-surface)] border border-[var(--appearance-border)] rounded-2xl shadow-sm r4m-scroll-x" role="region" aria-label={'Lost reports table'} tabIndex={0}>
      <table className="min-w-full">
        <caption className="sr-only">
          {'Lost reports, newest first'}
        </caption>
        <thead className="bg-stone-50 border-b border-stone-100">
          <tr>
            <th scope="col" className={thClass}>{'Lost Report'}</th>
            <th scope="col" className={thClass}>{'Item name'}</th>
            <th scope="col" className={thClass}>{'Category'}</th>
            <th scope="col" className={thClass}>{'County'}</th>
            <th scope="col" className={thClass}>{'Sub-county'}</th>
            <th scope="col" className={thClass}>{'Exact place'}</th>
            <th scope="col" className={thClass}>{'Lost Date/Time'}</th>
            <th scope="col" className={thClass}>{'Created'}</th>
            <th scope="col" className={thClass}>{'Status'}</th>
            <th scope="col" className={thClass}>{'Possible Matches'}</th>
            <th scope="col" className={thClass}>{'Actions'}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((report) => {
            // The EXISTING presentation map. An unknown status falls back to a
            // neutral badge showing the raw token, so an unexpected value can
            // never crash the console or render blank.
            const status = getLostReportStatusDisplay(report.status);
            // PHASE 16.1 (BATCH 1 FOLLOW-UP) — the reporter's own name for the
            // item, resolved ONCE per row through the shared display helper, so
            // the "is a name present?" rule exists in exactly one place.
            const itemName = getLostReportItemNameDisplay(report.item_name);
            const place = [report.location_area, report.location_landmark]
              .filter((v): v is string => Boolean(v && String(v).trim()))
              .join(' · ');
            return (
              <tr key={report.id} className="border-b border-stone-100 last:border-0">
                <td className={tdClass}>
                  <Badge variant="code">{report.id}</Badge>
                  {report.has_document_number && (
                    <span className="mt-1.5 block text-caption font-bold uppercase tracking-wider text-brand-muted-text">
                      {'Identifier recorded'}
                    </span>
                  )}
                </td>
                <td className={tdClass}>
                  {/* PHASE 16.1 (BATCH 1 FOLLOW-UP) — what the reporter said the
                      item was. On an UNCLASSIFIED row this is the only human
                      description of the object, so it is what an operator reads
                      to choose a category. A row with no usable name SAYS so
                      rather than showing an empty cell, and a long name is
                      ellipsised inside a bounded column (the full value stays
                      reachable through `title`) so one verbose report cannot
                      stretch the table. */}
                  {itemName.provided ? (
                    <span className="block max-w-[16rem] truncate font-bold text-stone-900" title={itemName.text}>
                      {itemName.text}
                    </span>
                  ) : (
                    <span className="text-stone-400">{itemName.text}</span>
                  )}
                </td>
                <td className={`${tdClass} font-bold text-stone-900`}>
                  {/* PHASE 16.1 (BATCH 1) — an UNCLASSIFIED report is labelled as
                      such. A blank cell or a raw `null` would read as a rendering
                      bug, and a bold empty cell is exactly what an operator would
                      fail to notice in a triage list. */}
                  {report.category_id ? (
                    <span>{categoryName(report.category_id)}</span>
                  ) : (
                    <Badge variant="warning">{'Unclassified'}</Badge>
                  )}
                  <ClassifyControl
                    reportId={report.id}
                    currentCategoryId={report.category_id}
                    categories={categories}
                    busy={classifyingId === report.id}
                    onClassify={onClassify}
                  />
                </td>
                <td className={tdClass}>{report.county}</td>
                <td className={tdClass}>{report.administrative_unit_name || <span className="text-stone-400">-</span>}</td>
                <td className={tdClass}>{place || <span className="text-stone-400">-</span>}</td>
                <td className={tdClass}>{formatWindow(report.lost_at_from, report.lost_at_to)}</td>
                <td className={tdClass}>{formatDateTime(report.created_at)}</td>
                <td className={tdClass}><Badge variant={status.variant}>{status.label}</Badge></td>
                <td className={tdClass}>
                  {report.possible_match_count === null
                    ? <span className="text-stone-400">{'Not applicable'}</span>
                    : <span className="inline-flex items-center gap-1.5 font-bold text-stone-900">
                        <FileSearch size={12} aria-hidden="true" className="text-accent-orange" />
                        {report.possible_match_count}
                      </span>}
                </td>
                <td className={tdClass}>
                  {report.archived_at ? (
                    <RestoreLostReportControl
                      reportId={report.id}
                      busy={restoringId === report.id}
                      onRestore={onRestore}
                    />
                  ) : report.status === 'active' ? (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <EditLostReportControl
                        reportId={report.id}
                        itemName={report.item_name}
                        locationArea={report.location_area}
                        locationLandmark={report.location_landmark}
                        busy={editingId === report.id}
                        onEdit={onEdit}
                      />
                      <WithdrawLostReportControl
                        reportId={report.id}
                        busy={withdrawingId === report.id}
                        onWithdraw={onWithdraw}
                      />
                      <ArchiveLostReportControl
                        reportId={report.id}
                        busy={archivingId === report.id}
                        canArchive={report.possible_match_count === 0}
                        onArchive={onArchive}
                      />
                    </div>
                  ) : <span className="text-stone-400">No action</span>}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/**
 * PHASE 16.1 (BATCH 1) — the per-row classification control.
 *
 * WHY IT IS ITS OWN COMPONENT
 *   Each row needs its OWN pending selection. Holding that in the table would
 *   mean one shared map that a re-render (or a page change) could desynchronise
 *   from the rows it describes. A component per row keeps `selected` local to the
 *   row it belongs to, and re-syncs it whenever the server's value changes after
 *   a refresh.
 *
 * THE TWO ACTIONS
 *   SAVE  — classifies (or RECLASSIFIES) to the chosen category. Disabled while
 *           nothing is chosen, and while the chosen value already equals the
 *           stored one, so a no-op request is never sent.
 *   CLEAR — returns the report to UNCLASSIFIED. Only offered when the report
 *           currently HAS a category, so the destructive direction is never the
 *           default and is never reachable by leaving the select empty.
 *
 * While `busy`, both controls are disabled. That mirrors the parent's
 * `classifyingId` guard, so a double click cannot become a second request.
 */
function ClassifyControl({
  reportId, currentCategoryId, categories, busy, onClassify,
}: {
  reportId: string;
  currentCategoryId: string | null;
  categories: any[];
  busy: boolean;
  onClassify: (reportId: string, categoryId: string | null) => void;
}) {
  const [selected, setSelected] = useState<string>(currentCategoryId || '');

  // The STORED value is the source of truth: after a confirmed change (or any
  // refresh) the control follows it instead of keeping a stale pick.
  useEffect(() => {
    setSelected(currentCategoryId || '');
  }, [currentCategoryId]);

  // Only categories with an English name are offered (the same rule the Finder's
  // select applies), so the control can never present a blank option.
  const options = (categories || []).filter((category: any) => category && category.id && category.name_en);
  const canSave = Boolean(selected) && selected !== (currentCategoryId || '') && !busy;

  return (
    <div className="mt-2 flex flex-wrap items-center gap-1.5">
      <label htmlFor={`classify-${reportId}`} className="sr-only">
        {`Item category for ${reportId}`}
      </label>
      <select
        id={`classify-${reportId}`}
        value={selected}
        onChange={(e) => setSelected(e.target.value)}
        disabled={busy || options.length === 0}
        className="h-8 max-w-[11rem] rounded-standard border border-[var(--appearance-border)] bg-[var(--appearance-surface)] px-2 text-xs text-[var(--appearance-text-primary)]"
      >
        <option value="">{'Select category'}</option>
        {options.map((category: any) => (
          <option key={category.id} value={category.id}>
            {category.name_en}
          </option>
        ))}
      </select>
      <Button
        variant="secondary"
        size="sm"
        disabled={!canSave}
        onClick={() => onClassify(reportId, selected)}
      >
        {busy ? 'Saving…' : 'Save'}
      </Button>
      {currentCategoryId && (
        <Button
          variant="ghost"
          size="sm"
          disabled={busy}
          onClick={() => onClassify(reportId, null)}
        >
          {'Clear'}
        </Button>
      )}
    </div>
  );
}

function WithdrawLostReportControl({ reportId, busy, onWithdraw }: {
  reportId: string;
  busy: boolean;
  onWithdraw: (reportId: string, reason: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState('');
  const close = () => { setOpen(false); setReason(''); setReasonError(''); };
  const submit = () => {
    const trimmed = reason.trim();
    if (trimmed.length < 5 || trimmed.length > 500) {
      setReasonError('Enter a reason between 5 and 500 characters.');
      return;
    }
    close();
    onWithdraw(reportId, trimmed);
  };
  return (
    <>
      <Button variant="danger" size="sm" disabled={busy} onClick={() => setOpen(true)}>
        {busy ? 'Removing…' : 'Remove'}
      </Button>
      <Modal
        open={open}
        onClose={close}
        title={`Remove lost report ${reportId}?`}
        closeLabel="Close"
        footer={<div className="flex justify-end gap-2"><Button variant="secondary" size="sm" onClick={close}>Cancel</Button><Button variant="danger" size="sm" onClick={submit}>Remove from matching</Button></div>}
      >
        <div className="space-y-3">
          <p className="text-sm text-[var(--appearance-text-secondary)]">This closes the active report and stops future matching. The customer’s report history and audit record are retained. Reports already in match review or closed cases cannot be removed here.</p>
          {reasonError && <Banner kind="error">{reasonError}</Banner>}
          <Textarea label="Reason (required and audit-logged)" id={`withdraw-lost-reason-${reportId}`} rows={3} value={reason} onChange={(e) => { setReason(e.target.value); setReasonError(''); }} />
        </div>
      </Modal>
    </>
  );
}

function ArchiveLostReportControl({ reportId, busy, canArchive, onArchive }: {
  reportId: string;
  busy: boolean;
  canArchive: boolean;
  onArchive: (reportId: string, reason: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const close = () => { setOpen(false); setReason(''); setError(''); };
  const submit = () => {
    const value = reason.trim();
    if (value.length < 5 || value.length > 500) { setError('Enter a reason between 5 and 500 characters.'); return; }
    close(); onArchive(reportId, value);
  };
  return (
    <>
      <Button variant="secondary" size="sm" disabled={busy || !canArchive} onClick={() => setOpen(true)}>
        {busy ? 'Archiving…' : 'Archive'}
      </Button>
      <Modal open={open} onClose={close} title={`Archive Lost Report ${reportId}?`} closeLabel="Close"
        footer={<div className="flex justify-end gap-2"><Button variant="secondary" size="sm" onClick={close}>Cancel</Button><Button variant="primary" size="sm" onClick={submit}>Archive record</Button></div>}>
        <div className="space-y-3">
          <p className="text-sm text-[var(--appearance-text-secondary)]">This hides the report from the active Admin operational list but keeps the customer record and audit history. Only classified reports with no possible found-item matches can be archived. This does not delete the report.</p>
          {!canArchive && <Banner kind="error">Resolve possible matches or classify this report before archiving.</Banner>}
          {error && <Banner kind="error">{error}</Banner>}
          <Textarea label="Reason (required and audit-logged)" id={`archive-lost-reason-${reportId}`} rows={3} value={reason} onChange={(e) => { setReason(e.target.value); setError(''); }} />
        </div>
      </Modal>
    </>
  );
}

function RestoreLostReportControl({ reportId, busy, onRestore }: {
  reportId: string;
  busy: boolean;
  onRestore: (reportId: string, reason: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const close = () => { setOpen(false); setReason(''); setError(''); };
  const submit = () => {
    const value = reason.trim();
    if (value.length < 5 || value.length > 500) { setError('Enter a reason between 5 and 500 characters.'); return; }
    close(); onRestore(reportId, value);
  };
  return (
    <>
      <Button variant="secondary" size="sm" disabled={busy} onClick={() => setOpen(true)}>{busy ? 'Restoring…' : 'Restore'}</Button>
      <Modal open={open} onClose={close} title={`Restore Lost Report ${reportId}?`} closeLabel="Close"
        footer={<div className="flex justify-end gap-2"><Button variant="secondary" size="sm" onClick={close}>Cancel</Button><Button variant="primary" size="sm" onClick={submit}>Restore record</Button></div>}>
        <div className="space-y-3">
          <p className="text-sm text-[var(--appearance-text-secondary)]">The report returns to Admin operational views. It remains private to its owner and Admin.</p>
          {error && <Banner kind="error">{error}</Banner>}
          <Textarea label="Reason (required and audit-logged)" id={`restore-lost-reason-${reportId}`} rows={3} value={reason} onChange={(e) => { setReason(e.target.value); setError(''); }} />
        </div>
      </Modal>
    </>
  );
}

function EditLostReportControl({ reportId, itemName, locationArea, locationLandmark, busy, onEdit }: {
  reportId: string;
  itemName: string | null;
  locationArea: string;
  locationLandmark: string | null;
  busy: boolean;
  onEdit: (reportId: string, updates: { item_name?: string; location_area?: string; location_landmark?: string | null }, reason: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(itemName || '');
  const [area, setArea] = useState(locationArea || '');
  const [landmark, setLandmark] = useState(locationLandmark || '');
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState('');
  const close = () => { setOpen(false); setReason(''); setReasonError(''); };
  const submit = () => {
    const trimmedReason = reason.trim();
    if (trimmedReason.length < 5 || trimmedReason.length > 500) {
      setReasonError('Enter a reason between 5 and 500 characters.');
      return;
    }
    if (name.trim().length < 2 || name.trim().length > 120 || area.trim().length < 2 || area.trim().length > 160 || landmark.trim().length > 160) {
      setReasonError('Check the item name and location lengths before saving.');
      return;
    }
    close();
    onEdit(reportId, {
      item_name: name.trim(),
      location_area: area.trim(),
      location_landmark: landmark.trim() || null,
    }, trimmedReason);
  };
  return (
    <>
      <Button variant="secondary" size="sm" disabled={busy} onClick={() => { setName(itemName || ''); setArea(locationArea || ''); setLandmark(locationLandmark || ''); setOpen(true); }}>
        {busy ? 'Saving…' : 'Edit'}
      </Button>
      <Modal
        open={open}
        onClose={close}
        title={`Edit lost report ${reportId}`}
        closeLabel="Close"
        footer={<div className="flex justify-end gap-2"><Button variant="secondary" size="sm" onClick={close}>Cancel</Button><Button variant="primary" size="sm" onClick={submit}>Save changes</Button></div>}
      >
        <div className="space-y-3">
          <p className="text-sm text-[var(--appearance-text-secondary)]">Only the item label and coarse location can be corrected here. Category classification remains a separate action; private document identifiers and owner details are not editable.</p>
          <label className="block space-y-1 text-sm font-semibold">Item name<input className="w-full rounded-lg border border-[var(--appearance-border)] bg-[var(--appearance-surface)] px-3 py-2" value={name} maxLength={120} onChange={(e) => setName(e.target.value)} /></label>
          <label className="block space-y-1 text-sm font-semibold">Location area<input className="w-full rounded-lg border border-[var(--appearance-border)] bg-[var(--appearance-surface)] px-3 py-2" value={area} maxLength={160} onChange={(e) => setArea(e.target.value)} /></label>
          <label className="block space-y-1 text-sm font-semibold">Landmark (optional)<input className="w-full rounded-lg border border-[var(--appearance-border)] bg-[var(--appearance-surface)] px-3 py-2" value={landmark} maxLength={160} onChange={(e) => setLandmark(e.target.value)} /></label>
          <Textarea label="Reason (required and audit-logged)" id={`edit-lost-reason-${reportId}`} rows={3} value={reason} onChange={(e) => { setReason(e.target.value); setReasonError(''); }} />
          {reasonError && <Banner kind="error">{reasonError}</Banner>}
        </div>
      </Modal>
    </>
  );
}
