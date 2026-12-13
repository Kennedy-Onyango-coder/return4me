import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, ArrowRight, CalendarDays, CheckCircle2, Clock, Loader2, MapPin, Plus, RefreshCw, Search, Smartphone } from 'lucide-react';
import { Badge, Banner, Button, EmptyState, Skeleton, ICON_SIZE } from '../ui';
import PossibleMatches, { categoryLabel, type MatchesLoadState } from './PossibleMatches';
import LostReportWizard from './LostReportWizard';
import {
  fetchLostReportMatches,
  listMyLostReports,
  type LostReportView,
} from '../../services/lostReportsApi';
import {
  getLostReportStatusDisplay,
  isSearchingStatus,
} from '../../config/lostReportPresentation';

// ===========================================================================
// MY LOST REPORTS (Phase 9C)
// ===========================================================================
// The authenticated customer's lost-report section: the report list, the
// reporting wizard, and each report's possible matches.
//
// WHY THIS OWNS THE DATA
//   A report's matches are loaded ONCE here and shared with both the list card
//   (which reports whether candidates exist) and the matches panel (which
//   renders them) — so expanding a card never triggers a second request, and
//   re-rendering never triggers one at all.
//
// RATE-LIMIT AWARENESS
//   GET /api/lost-reports/:id/matches is rate-limited per customer by Phase 9B,
//   so the section does NOT fan out indefinitely: it pre-loads matches for at
//   most AUTO_LOAD_MATCH_LIMIT active reports and leaves the rest on an explicit
//   "Check for possible matches" action the customer controls.
//
// WHAT IT NEVER DOES
//   No match is computed here. Every candidate comes from the Phase 9B API; this
//   section performs no scoring, no comparison and no item enrichment.

interface Props {
  /** Enters the existing claim journey (public /item/:id page). */
  onOpenItem: (itemId: string) => void;
  /** 401 from any read — hand back to the account surface. */
  onSessionExpired: () => void;
  /**
   * PHASE 11A — open the reporting wizard immediately instead of the report
   * list. Used by the public /report-lost entry point, where the visitor has
   * explicitly asked to REPORT something and should not have to find the button
   * a second time. Defaults to false, so the account dashboard's behaviour is
   * byte-for-byte unchanged. This adds no second form: it only changes which
   * view of the SAME section is shown first.
   */
  startInWizard?: boolean;
  /**
   * PRESENTATION ONLY (Phase 15, Batch 1). Suppresses this section's own
   * heading + description when the PRIVATE account dashboard renders it,
   * because the dashboard owns that section's single page-level heading. The
   * public /report-lost page does not pass it, so its heading is unchanged.
   * No state, handler, service call or request is affected by this flag.
   */
  hideHeading?: boolean;
  /** Compact overview presentation: show real candidate matches without the
   * report-management list or wizard controls. Data and rate-limit ownership
   * remain in this component and use the same bounded existing reads. */
  summaryOnly?: boolean;
  /** Opens the artboard-first matches view with a route into full report management. */
  artboardMode?: boolean;
  /** Reports and candidate counts from the section's existing cached reads. */
  onSummaryChange?: (summary: { activeReportCount: number; possibleMatchCount: number; itemName: string | null }) => void;
  /**
   * GROUP C — fired with the new report's reference once a report has been
   * created, AFTER this section has refreshed its own list. The public
   * /report-lost page uses it to swap its card for the artboard's success panel;
   * the private account dashboard does not pass it and is unchanged. It adds no
   * request and no second submit path — `onCreated` still does all the work.
   */
  onReportCreated?: (reference: string, unclassified: boolean) => void;
}

/**
 * How many ACTIVE reports have their matches pre-loaded on mount. Bounds the
 * per-customer match-lookup budget (Phase 9B allows 20/15 min in production)
 * while still answering "are there possible matches?" for the realistic case of
 * a customer with one or two open reports.
 */
export const AUTO_LOAD_MATCH_LIMIT = 3;

function formatDate(value: string | null): string {
  if (!value) return '';
  const d = new Date(value);
  if (isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric',
  });
}

function formatWindow(from: string | null, to: string | null): string {
  const opts: Intl.DateTimeFormatOptions = { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' };
  const fmt = (value: string | null) => {
    if (!value) return '';
    const d = new Date(value);
    return isNaN(d.getTime()) ? '' : d.toLocaleString('en-GB', opts);
  };
  const a = fmt(from);
  const b = fmt(to);
  if (!a) return '';
  return b && b !== a ? `${a} — ${b}` : a;
}

/** One-line "what was lost" summary from the report's own fields. */
export function lostReportSummary(report: LostReportView): string {
  const attributes = [report.brand, report.model, report.colour, report.material]
    .filter((v): v is string => Boolean(v && v.trim()))
    .join(' · ');
  const parts = [attributes, report.description, report.distinctive_marks]
    .filter((v): v is string => Boolean(v && v.trim()));
  return parts.join(' — ');
}

export default function LostReportsSection({ onOpenItem, onSessionExpired, startInWizard = false, hideHeading = false, summaryOnly = false, artboardMode = false, onSummaryChange, onReportCreated }: Props) {



  const [categories, setCategories] = useState<any[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [reports, setReports] = useState<LostReportView[] | null>(null);
  const [reportsLoading, setReportsLoading] = useState(true);
  const [reportsError, setReportsError] = useState<string | null>(null);
  const [matchesByReport, setMatchesByReport] = useState<Record<string, MatchesLoadState>>({});
  const [expandedReport, setExpandedReport] = useState<string | null>(null);
  const [wizardOpen, setWizardOpen] = useState(startInWizard);
  const [createdReference, setCreatedReference] = useState<string | null>(null);
  const [createdUnclassified, setCreatedUnclassified] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [showManageView, setShowManageView] = useState(false);

  // Publish a presentation summary from the same report/match cache this
  // section already owns. This does not add a request or move read ownership.
  useEffect(() => {
    const active = (reports || []).filter((report) => isSearchingStatus(report.status));
    const possibleMatchCount = active.reduce((count, report) => {
      const state = matchesByReport[report.id];
      return count + (state?.status === 'ready' ? (state.data?.matches || []).length : 0);
    }, 0);
    onSummaryChange?.({ activeReportCount: active.length, possibleMatchCount, itemName: active[0]?.item_name || null });
  }, [reports, matchesByReport, onSummaryChange]);

  const mountedRef = useRef(true);
  // GROUP C — the ref is re-armed when the effect RUNS, not only when it is
  // created. A mount -> cleanup -> re-run cycle (React's development remount
  // check, and any parent that remounts this section) used to leave the ref
  // false forever, so the category and report loads below resolved and were then
  // thrown away: the wizard sat on "Loading categories…" and the list on its
  // skeleton even though both requests had answered 200. FinderView has always
  // re-armed its own mounted ref this way; this is the same two lines.
  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  // The session-expiry callback is held in a ref rather than listed as a
  // dependency of the loaders below. Both loaders are dependencies of the
  // effect that fetches the report list, and a parent that re-creates the
  // callback on its own re-render would otherwise change their identity and
  // re-trigger the fetch — i.e. a request loop driven by unrelated state
  // changes higher up the tree. The ref keeps fetching tied to `lang` only.
  const onSessionExpiredRef = useRef(onSessionExpired);
  useEffect(() => { onSessionExpiredRef.current = onSessionExpired; }, [onSessionExpired]);

  /** Loads one report's matches into the shared cache. Read-only by design. */
  const loadMatches = useCallback(async (reference: string) => {
    setMatchesByReport((prev) => ({ ...prev, [reference]: { status: 'loading' } }));
    const result = await fetchLostReportMatches(reference);
    if (!mountedRef.current) return;

    if (result.ok && result.data) {
      setMatchesByReport((prev) => ({ ...prev, [reference]: { status: 'ready', data: result.data } }));
      return;
    }
    if (result.error?.kind === 'auth') onSessionExpiredRef.current();
    setMatchesByReport((prev) => ({
      ...prev,
      [reference]: {
        status: 'error',
        errorKind: result.error?.kind,
      },
    }));
  }, []);

  const loadReports = useCallback(async (opts: { isRefresh?: boolean } = {}) => {
    if (opts.isRefresh) setRefreshing(true); else setReportsLoading(true);
    setReportsError(null);

    const result = await listMyLostReports();
    if (!mountedRef.current) return;

    if (!result.ok || !result.data) {
      if (result.error?.kind === 'auth') onSessionExpiredRef.current();
      setReportsError(
        result.error?.kind === 'auth'
          ? 'Your session has ended. Please sign in again.'
          : 'We could not load your lost reports. Please try again.'
      );
      // Preserve the last successful list on refresh failure. On the initial
      // read, keep null so the UI cannot mistake unavailable data for no reports.
      setReportsLoading(false);
      setRefreshing(false);
      return;
    }

    // Newest first — the server returns its own order, which is insertion order.
    const list = [...result.data.lost_reports].sort(
      (a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime()
    );
    setReports(list);
    setReportsLoading(false);
    setRefreshing(false);

    // Pre-load matches for the first few ACTIVE reports only (see the
    // rate-limit note at the top of this file). Closed reports are never
    // queried: the server would only tell us matching is inactive.
    const activeToPreload = list.filter((report) => isSearchingStatus(report.status)).slice(0, AUTO_LOAD_MATCH_LIMIT);
    for (const report of activeToPreload) {
      setMatchesByReport((prev) => (prev[report.id] ? prev : { ...prev, [report.id]: { status: 'loading' } }));
    }
    for (const report of activeToPreload) {
      // Sequential on purpose: a burst of parallel lookups is exactly what the
      // Phase 9B limiter exists to stop.
      // eslint-disable-next-line no-await-in-loop
      await loadMatches(report.id);
    }
  }, [loadMatches]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/categories');
        if (res.ok) {
          const data = await res.json();
          if (!cancelled && mountedRef.current) setCategories(Array.isArray(data) ? data : []);
        }
      } catch {
        // Category names are cosmetic here; the raw category id is shown
        // instead and nothing else degrades.
      } finally {
        if (!cancelled && mountedRef.current) setCategoriesLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => { loadReports(); }, [loadReports]);

  const handleCreated = async (reference: string, unclassified = false) => {
    setWizardOpen(false);
    setCreatedReference(reference);
    setCreatedUnclassified(unclassified);
    // loadReports preloads matches for the newest active reports (the newly
    // created report is first in that list), so do not spend a second rate-limit
    // slot requesting the same report again here.
    await loadReports({ isRefresh: true });
    // GROUP C — the public page's success panel, announced only after the list
    // this section owns has been refreshed. Presentation only: the reference is
    // the one the server returned and nothing else moves.
    onReportCreated?.(reference, unclassified);
  };

  // ---------------- OVERVIEW MATCH SUMMARY ----------------
  // Reuse this component's existing bounded reads, but keep the Overview
  // deliberately compact. The full report-management surface remains in Lost.
  if ((summaryOnly || artboardMode) && !showManageView) {
    const activeReports = (reports || [])
      .filter((report) => isSearchingStatus(report.status))
      .slice(0, AUTO_LOAD_MATCH_LIMIT);
    const candidates = activeReports.flatMap((report) => {
      const state = matchesByReport[report.id] || { status: 'idle' as const };
      return state.status === 'ready'
        ? (state.data?.matches || []).slice(0, 2).map((match: any) => ({ report, match }))
        : [];
    }).slice(0, 2);

    return (
      <div className="r4m-claimant-matches-card">
        <div className="r4m-claimant-matches-heading">
          <div>
            <h2 className="r4m-claimant-matches-title">{'Possible matches for your lost report'}</h2>
            {activeReports[0] && (
              <p className="r4m-claimant-matches-caption">
                {'Lost report '}{activeReports[0].id}{' · '}{activeReports[0].item_name || 'Lost item'}
                {activeReports[0].location_area ? ' · ' + activeReports[0].location_area : ''}
                {activeReports[0].lost_at_from ? ' · ' + formatDate(activeReports[0].lost_at_from) : ''}
              </p>
            )}
          </div>
          {artboardMode ? (
            <Button variant="secondary" size="md" onClick={() => setShowManageView(true)}>{'Edit report'}</Button>
          ) : (
            <span className="text-xs font-semibold text-brand-muted-text">{'Not confirmed as yours'}</span>
          )}
        </div>
        {reportsLoading ? (
          <div className="space-y-3" aria-busy="true">
            <span className="sr-only">{'Checking possible matches'}</span>
            <Skeleton shape="card" className="w-full" />
          </div>
        ) : reportsError ? (
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <Banner kind="error" className="flex-1">{reportsError}</Banner>
            <Button variant="secondary" size="md" onClick={() => void loadReports({ isRefresh: true })} loading={refreshing}>
              {'Try again'}
            </Button>
          </div>
        ) : activeReports.length === 0 ? (
          <EmptyState
            icon={Search}
            title={'No active lost reports'}
            description={'File a lost report to see possible matches here.'}
          />
        ) : candidates.length === 0 ? (
          <p className="rounded-xl border border-brand-border bg-white p-4 text-sm text-brand-muted-text">
            {'We are checking eligible found items for your active reports.'}
          </p>
        ) : (
          <ul className="r4m-claimant-match-list">
            {candidates.map(({ report, match }) => (
              <li key={match.id} className="r4m-claimant-match-item">
                <div className="r4m-claimant-match-thumb" aria-hidden="true">
                  <Smartphone size={ICON_SIZE.feature} aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="r4m-claimant-match-name">{match.item_name?.trim() || 'Found item'}</h3>
                  <p className="r4m-claimant-match-location">
                    {match.location_description || match.found_county || report.location_area || ''}
                    {match.found_at ? ' · Found ' + formatDate(match.found_at) : ''}
                  </p>
                  <Badge variant="success">{(match.match_reasons || []).length >= 3 ? 'Strong match' : 'Possible match'}</Badge>
                </div>
                <Button variant="ghost" size="md" onClick={() => onOpenItem(match.id)} aria-label={'View possible match'}>
                  <ArrowRight size={ICON_SIZE.ui} aria-hidden="true" />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  }

  // ---------------- WIZARD MODE ----------------
  if (wizardOpen) {
    // GROUP C — on the public /report-lost entry point the page itself renders
    // the drawing's heading ("Report a lost item" + its one-line explanation)
    // above the card, and the card in the drawing starts at the step rail. The
    // section's own copy of that heading therefore stays only for the private
    // account dashboard (which opens the wizard from a button and has no page
    // heading of its own) — the same `startInWizard` flag that opened this view.
    // No state, request or submit path changes.
    return (
      <div className="space-y-5">
        {!startInWizard && (
          <div>
            <h2 className="text-base font-extrabold text-brand-dark-text">
              {'Report a lost item'}
            </h2>
            <p className="mt-1 text-xs text-brand-muted-text leading-relaxed max-w-xl">
              {'Tell us what you lost and where. We will compare it with found items that are eligible to be claimed.'}
            </p>
          </div>
        )}

        <LostReportWizard
          categories={categories}
          categoriesLoading={categoriesLoading}
          onCancel={() => setWizardOpen(false)}
          onCreated={handleCreated}
        />
      </div>
    );
  }

  // ---------------- LIST MODE ----------------
  return (
    <div className="space-y-5">
      {artboardMode && showManageView && (
        <Button variant="ghost" size="md" onClick={() => setShowManageView(false)}>
          {'Back to possible matches'}
        </Button>
      )}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          {!hideHeading && (
            <>
            <h2 className="text-base font-extrabold text-brand-dark-text">
              {'My lost reports'}
            </h2>
            <p className="mt-1 text-xs text-brand-muted-text leading-relaxed max-w-xl">
              {'Reports you have filed with Return4me. Anything that looks similar to a report is shown as a possible match — never as a confirmation.'}
            </p>
            </>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="ghost"
            size="md"
            onClick={() => loadReports({ isRefresh: true })}
            loading={refreshing}
            aria-label={'Refresh lost reports'}
          >
            <RefreshCw size={16} />
          </Button>
          <Button
            variant="primary"
            size="md"
            onClick={() => { setCreatedReference(null); setCreatedUnclassified(false); setWizardOpen(true); }}
          >
            <Plus size={16} /> {'Report something lost'}
          </Button>
        </div>
      </div>

      {createdReference && (
        <Banner
          kind="success"
          onDismiss={() => { setCreatedReference(null); setCreatedUnclassified(false); }}
          dismissLabel={'Dismiss'}
        >
          {'Your report has been submitted.'}{' '}
          <span className="font-mono font-bold">{createdReference}</span>
          {'. '}
          {createdUnclassified
            ? 'It is awaiting category classification. Possible matches can be checked after an administrator assigns a category.'
            : 'We will compare it with eligible found items.'}
        </Banner>
      )}

      {reportsError && (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <Banner kind="error" className="flex-1">{reportsError}</Banner>
          <Button
            variant="secondary"
            size="md"
            onClick={() => void loadReports({ isRefresh: true })}
            loading={refreshing}
          >
            {'Try again'}
          </Button>
        </div>
      )}

      {reportsLoading ? (
        <div className="space-y-3" aria-busy="true">
          <span className="sr-only">{'Loading your lost reports…'}</span>
          <Skeleton shape="card" className="w-full" />
          <Skeleton shape="card" className="w-full" />
        </div>
      ) : reports === null ? null : reports.length === 0 ? (
        <EmptyState
          icon={Search}
          title={"You haven't reported a lost item yet"}
          description={'Reporting something lost lets Return4me compare it with found items that are eligible to be claimed, and show you anything that looks similar.'}
          action={(
            <Button variant="primary" size="md" onClick={() => setWizardOpen(true)}>
              <Plus size={14} /> {'Report something lost'}
            </Button>
          )}
        />
      ) : (
        <ul className="space-y-4">
          {(reports || []).map((report) => (
            <ReportCard
              key={report.id}
              report={report}
              categories={categories}
              matchesState={matchesByReport[report.id] || { status: 'idle' }}
              expanded={expandedReport === report.id}
              onToggle={() => setExpandedReport(expandedReport === report.id ? null : report.id)}
              onCheck={() => loadMatches(report.id)}
              onOpenItem={onOpenItem}
              onSessionExpired={onSessionExpired}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

/**
 * One report in the list. Communicates, at a glance: what was lost, its
 * category, where and roughly when, its current state, whether possible matches
 * are available, and the next action.
 *
 * For a CLOSED report (resolved / cancelled / lapsed) the match affordance is
 * not offered at all — the status explanation says matching is no longer active,
 * so an empty result can never be mistaken for a fresh search.
 */
function ReportCard({
  report, categories, matchesState, expanded, onToggle, onCheck, onOpenItem, onSessionExpired,
}: {
  report: LostReportView;
  categories: any[];
  matchesState: MatchesLoadState;
  expanded: boolean;
  onToggle: () => void;
  onCheck: () => void;
  onOpenItem: (itemId: string) => void;
  onSessionExpired: () => void;
}) {



  const status = getLostReportStatusDisplay(report.status);
  const summary = lostReportSummary(report);
  const category = categoryLabel(categories, report.category_id);
  const itemHeading = report.item_name?.trim() || 'Lost item';
  const reportedDate = formatDate(report.created_at);
  const updatedDate = formatDate(report.updated_at);
  const window = formatWindow(report.lost_at_from, report.lost_at_to);
  const place = [report.administrative_unit_name, report.location_area, report.county].filter(Boolean).join(', ');

  // Whether candidates exist is known only after a lookup; the badge states that
  // honestly ("Not checked yet") instead of implying there are none.
  let availability: { variant: 'success' | 'neutral' | 'warning'; icon: any; label: string; spin?: boolean } | null = null;
  if (status.searching) {
    if (matchesState.status === 'idle') {
      availability = { variant: 'neutral', icon: Search, label: 'Not checked yet' };
    } else if (matchesState.status === 'loading') {
      availability = { variant: 'neutral', icon: Loader2, label: 'Checking…', spin: true };
    } else if (matchesState.status === 'error') {
      availability = { variant: 'warning', icon: AlertTriangle, label: 'Could not check' };
    } else if (matchesState.status === 'ready') {
      const count = (matchesState.data?.matches || []).length;
      availability = count > 0
        ? {
            variant: 'success',
            icon: CheckCircle2,
            label: count === 1
              ? '1 possible match'
              : `${count} possible matches`,
          }
        : { variant: 'neutral', icon: Search, label: 'No matches yet' };
    }
  }

  return (
    <li className="bg-white border border-brand-border rounded-2xl p-4 sm:p-5 space-y-3">
      <div className="min-w-0 space-y-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={status.variant}>{status.label}</Badge>
          <Badge variant="code">{report.id}</Badge>
          <Badge variant={report.category_id ? 'neutral' : 'warning'}>{category}</Badge>
        </div>

        {/* Show the reporter's own item name first. Older reports may not have
            that field, so the neutral fallback never invents an item identity. */}
        <p className="text-sm sm:text-base font-extrabold text-brand-dark-text break-words">{itemHeading}</p>

        {summary && (
          <p className="text-xs text-brand-muted-text leading-relaxed break-words">{summary}</p>
        )}

        {/* The same three facts as before, now labelled for assistive tech and
            grouped instead of reading as one flat line. No value changed. */}
        <dl className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-brand-muted-text">
          {place && (
            <div className="flex items-center gap-1.5">
              <dt className="sr-only">{'Where it was lost'}</dt>
              <MapPin size={13} aria-hidden="true" className="shrink-0 text-accent-orange" />
              <dd>{place}</dd>
            </div>
          )}
          {window && (
            <div className="flex items-center gap-1.5">
              <dt className="sr-only">{'When it was lost'}</dt>
              <CalendarDays size={13} aria-hidden="true" className="shrink-0 text-accent-orange" />
              <dd>{'Lost'}: {window}</dd>
            </div>
          )}
          {reportedDate && (
            <div className="flex items-center gap-1.5">
              <dt className="sr-only">{'When it was reported'}</dt>
              <Clock size={13} aria-hidden="true" className="shrink-0 text-accent-orange" />
              <dd>{'Reported'} {reportedDate}</dd>
            </div>
          )}
          {updatedDate && updatedDate !== reportedDate && (
            <div className="flex items-center gap-1.5">
              <dt className="sr-only">{'When this report was last updated'}</dt>
              <RefreshCw size={13} aria-hidden="true" className="shrink-0 text-accent-orange" />
              <dd>{'Last updated'} {updatedDate}</dd>
            </div>
          )}
        </dl>

        {status.description && (
          <p className="text-xs text-brand-muted-text leading-relaxed">{status.description}</p>
        )}

        {status.searching && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Button
              variant="secondary"
              size="md"
              onClick={onToggle}
              aria-expanded={expanded}
              aria-controls={`lost-report-matches-${report.id}`}
            >
              <Search size={15} />
              {expanded
                ? 'Hide possible matches'
                : 'Possible matches'}
            </Button>
            {availability && (
              <Badge variant={availability.variant} icon={availability.icon}>
                <span className={availability.spin ? 'motion-safe:animate-pulse' : undefined}>
                  {availability.label}
                </span>
              </Badge>
            )}
          </div>
        )}
      </div>

      {expanded && status.searching && (
        <div id={`lost-report-matches-${report.id}`} className="space-y-3 border-t border-brand-border pt-4">
          {/* Names the region this disclosure opened, so the candidates read as
              a child of THIS report rather than as unrelated entries. */}
          <p className="text-caption font-extrabold uppercase tracking-widest text-brand-muted-text">
            {'Possible matches'}
          </p>
          <PossibleMatches
            categories={categories}
            state={matchesState}
            onReload={onCheck}
            onOpenItem={onOpenItem}
            onSessionExpired={onSessionExpired}
          />
        </div>
      )}
    </li>
  );
}


