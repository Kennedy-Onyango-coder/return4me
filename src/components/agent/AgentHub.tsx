import React from 'react';
import ClaimVerificationEvidence from '../ClaimVerificationEvidence';
import { agentClaimBadge, getClaimStatusDisplay } from '../claimStatus';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
// UX-13 - the workspace chrome adopts the SAME shared primitives the rest of the
// design system uses, rather than a local one-off surface per section.
import EmptyState from '../ui/EmptyState';
import StatCard from '../ui/StatCard';
import { ICON_SIZE } from '../ui/iconSize';
import { ShieldCheck, CheckCircle, AlertCircle, Loader2, Eye, RefreshCw, ClipboardList, PackageOpen, Clock, Inbox, Upload } from 'lucide-react';
import AgentVerificationPanel from './AgentVerificationPanel';
import AgentRejectionPanel from './AgentRejectionPanel';
// BATCH 1 (UX-02): focus-return target ids for the inline panels. Pure DOM
// helpers only; the Hub remains hook-free and presentation-only.
import { panelTriggerId } from './panelFocus';
import { formatEarnings, isFiniteNumber } from '../../utils/formatMoney';
// SEC-002 / AGT-006 — the ONE canonical destination masker, the same function the
// settlement executor writes into audit rows and the payout-settings surface
// renders. Imported rather than re-implemented so the visible form of a payout
// number cannot drift between the agent's own screens and an operator's.
import { maskPayoutDestinationForLog } from '../../config/payoutDestinations';

/**
 * AGENTHUB STRUCTURAL EXTRACTION — BATCH A (typed domain prop contracts).
 *
 * These four interfaces are PURE PROP GROUPING. They document which workflow
 * owns which prop; they do NOT relocate state, change ownership, or alter any
 * setter/callback signature. Every value below still arrives from
 * `useAgentOperations` (or `App`, for `lang`/`t`/`categories`) exactly as
 * before, and AgentHub remains presentation-only (0 useState, 0 useEffect,
 * 0 fetch).
 */

/** Queue lifecycle: profile/earnings read model, both queues, lookup, retry. */
export interface AgentHubQueueProps {
  agentProfile: any | null;
  agentEarnings: any | null;
  expectedDropoffs: any[];
  holdingPickups: any[];
  queueError: string;
  queueLoading: boolean;
  retryQueue: () => void;
  dropoffCodeInput: string;
  setDropoffCodeInput: (v: string) => void;
  handleLookupDropoff: (e: React.FormEvent) => void;
}

/**
 * Item-verification form. `categories` lives here deliberately: its ONLY
 * consumer in this file is the verification category `<select>`, so it is a
 * verification concern rather than a generic configuration prop.
 */
export interface AgentHubVerificationProps {
  verifyingItemId: string | null;
  setVerifyingItemId: (id: string | null) => void;
  openVerificationPanel: (item: any) => void;
  verifyCategoryId: string;
  setVerifyCategoryId: (v: string) => void;
  verifyName: string;
  setVerifyName: (v: string) => void;
  verifyDocNumber: string;
  setVerifyDocNumber: (v: string) => void;
  verifyDescription: string;
  setVerifyDescription: (v: string) => void;
  verifyFoundArea: string;
  setVerifyFoundArea: (v: string) => void;
  verifyPhysicallyChecked: boolean;
  setVerifyPhysicallyChecked: (v: boolean) => void;
  verifyReason: string;
  setVerifyReason: (v: string) => void;
  verifyReasonDetail: string;
  setVerifyReasonDetail: (v: string) => void;
  verifyError: string;
  categoryProposalName?: string;
  setCategoryProposalName?: (value: string) => void;
  categoryProposalBusy?: boolean;
  categoryProposalMessage?: string;
  submitAgentCategoryProposal?: (item: any) => void;
  hasCorrections: (item: any) => boolean;
  handleSubmitVerification: (item: any, outcome: 'confirmed' | 'corrected') => void;
  categories: any[];
}

/** Drop-off rejection panel: reason, `Other` custom text, submit, cancel. */
export interface AgentHubRejectionProps {
  rejectingItemId: string | null;
  setRejectingItemId: (id: string | null) => void;
  rejectionReason: string;
  setRejectionReason: (v: string) => void;
  rejectionCustomText: string;
  setRejectionCustomText: (v: string) => void;
  handleRejectDropoff: (dropoffCode: string) => void;
}

/**
 * Cross-cutting operational feedback and busy state. `actionProcessing` and
 * `processingItemId` drive the shared per-item busy predicate used by ALL three
 * workflows, and the viewing/handover handlers are the two handover-queue
 * events, so this group is intentionally cross-cutting rather than a strict
 * single-workflow domain.
 */
export interface AgentHubFeedbackProps {
  actionSuccessMsg: string;
  operationError: string;
  setOperationError: (m: string) => void;
  actionProcessing: boolean;
  /**
   * PHASE 16.1 BATCH 4B-1 (B3) - THE PER-ITEM BUSY IDENTITY.
   *
   * `actionProcessing` is a single global flag, so one card's action used to
   * disable and spin every card in the Hub. This prop carries WHICH record is
   * actually in flight, and it is populated by AgentView (the Hub stays
   * presentational and hook-free):
   *   * drop-off actions  (verify/correct, reject)      -> the item's drop-off
   *     code (`item.id`, an R4M- code)
   *   * held-item actions (confirm viewing, handover)   -> the claim id
   *     (`item.associatedClaim.id`, a CLM- id)
   * Those two namespaces are disjoint, so one field is unambiguous here.
   *
   * This is a UX guard only: it never authorizes anything. The server-side
   * ownership guards, the claim-status CAS in transitionClaimStatus, and the
   * pickup-code check remain the authoritative protections against a duplicate
   * or unauthorized submission - and `actionProcessing` is retained alongside
   * it for the modal-driven operations whose global protection is deliberate.
   */
  processingItemId: string | null;
  handleConfirmViewing: (claimId: string) => void;
  handleConfirmHandover: (claimId: string) => void;
}

/**
 * The composed AgentHub contract. It is exactly the union of the four domain
 * contracts plus the two application-level props App owns (`lang`, `t`).
 *
 * `refreshCategories` is intentionally ABSENT: it was passed in but never read
 * here. It remains an operational concern of `useAgentOperations`, which still
 * calls it when opening the verification panel.
 */
export interface AgentHubProps
  extends AgentHubQueueProps,
    AgentHubVerificationProps,
    AgentHubRejectionProps,
    AgentHubFeedbackProps {
  t: any;
  shopPhotoFile: File | null;
  idDocumentFile: File | null;
  setShopPhotoFile: (file: File | null) => void;
  setIdDocumentFile: (file: File | null) => void;
  uploadAgentDocuments: () => void;
  documentsUploading: boolean;
  documentsError: string;
  documentsSuccess: string;
}

function formatAgentReportedAt(value: unknown): string | null {
  if (typeof value !== 'string' && !(value instanceof Date)) return null;
  const date = new Date(value instanceof Date ? value.getTime() : value);
  if (!Number.isFinite(date.getTime())) return null;
  return date.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function AgentHub({ t, ...props }: AgentHubProps) {
  /**
   * PHASE 16.1 BATCH 4B-1 (B3) - per-item busy predicate.
   *
   * A card's action controls are busy ONLY when this exact record is the one in
   * flight, so a long handover no longer greys out an unrelated drop-off (and
   * vice versa). The identity arrives through props because the Hub owns no
   * state of its own - AgentView remains the single owner of hub state, and the
   * server remains the single authority on what an agent may actually do.
   */
  const isItemBusy = (id: string | null | undefined) =>
    Boolean(id) && props.processingItemId === id;

  const itemContextLabel = (item: any) => {
    const title = [item.title, item.item_title, item.description]
      .find((value) => typeof value === 'string' && value.trim());
    return title ? title.trim() : t.agentItemContextUnavailable;
  };

  const itemHeading = (item: any) => itemContextLabel(item);
  const itemReference = (item: any) => item.id;

  const itemLocationLabel = (item: any) => {
    const parts = [item.county, item.found_area, item.found_area_details]
      .filter((value) => typeof value === 'string' && value.trim())
      .map((value) => value.trim());
    return parts.length ? [...new Set(parts)].join(' · ') : t.agentItemContextUnavailable;
  };

  const claimBadgeVariant = (item: any) => {
    if (!item.associatedClaim?.status) return 'neutral' as const;
    return getClaimStatusDisplay(item.associatedClaim.status).variant;
  };

  /**
   * UX-13 - OPERATIONAL SUMMARY COUNTS.
   *
   * These read ONLY the two queues this Hub already renders and the claim status
   * the queue endpoint already attaches, so the summary can never state anything
   * the agent could not verify by reading the lists below it. They are plain
   * render-time derivations - no state, no memo, no second fetch - and they do
   * not replace the per-queue counts at the queue headings.
   */
  const countClaimsInStatus = (status: string) =>
    props.holdingPickups.filter((item: any) => item.associatedClaim?.status === status).length;

  const actionQueueCount =
    props.expectedDropoffs.length +
    countClaimsInStatus('awaiting_agent_confirmation') +
    countClaimsInStatus('escrow_held');

  const waitingOnOwnerCount = countClaimsInStatus('pending_payment');

  const ItemMetadata = ({ item }: { item: any }) => {
    const reportedAt = formatAgentReportedAt(item.created_at);
    const foundDate = typeof item.found_date === 'string'
      ? new Date(`${item.found_date}T00:00:00`).toLocaleDateString('en-KE', { day: '2-digit', month: 'short', year: 'numeric' })
      : null;
    return (
      <div className="grid gap-2 text-small text-[var(--appearance-text-secondary)] sm:grid-cols-2" aria-label={t.agentItemContextItem}>
        {item.category_name || item.category_id ? (
          <p className="min-w-0 break-words"><span className="font-semibold text-[var(--appearance-text-muted)]">{t.agentItemContextCategory}:</span>{' '}{item.category_name || item.category_id}</p>
        ) : null}
        {item.reported_document_type && <p className="min-w-0 break-words"><span className="font-semibold text-[var(--appearance-text-muted)]">Finder-reported document type (unverified):</span>{' '}{item.reported_document_type}</p>}
        {foundDate && <p className="min-w-0 break-words"><span className="font-semibold text-[var(--appearance-text-muted)]">Date found (Finder-reported):</span>{' '}{foundDate}</p>}
        <p className="min-w-0 break-words"><span className="font-semibold text-[var(--appearance-text-muted)]">{t.agentItemContextLocation}:</span>{' '}{itemLocationLabel(item)}</p>
        {item.item_attributes && Object.values(item.item_attributes).some((value: any) => typeof value === 'string' && value.trim()) ? (
          <p className="min-w-0 break-words sm:col-span-2">
            <span className="font-semibold text-[var(--appearance-text-muted)]">Additional details:</span>{' '}
            {[
              item.item_attributes.brand && `Brand: ${item.item_attributes.brand}`,
              item.item_attributes.model && `Model: ${item.item_attributes.model}`,
              item.item_attributes.colour && `Colour: ${item.item_attributes.colour}`,
              item.item_attributes.institution && `Institution: ${item.item_attributes.institution}`,
              item.item_attributes.qualification && `Qualification: ${item.item_attributes.qualification}`,
              item.item_attributes.issueYear && `Year: ${item.item_attributes.issueYear}`,
            ].filter(Boolean).join(' · ')}
          </p>
        ) : null}
        {reportedAt ? (
          <p className="min-w-0 break-words">
            <span className="font-semibold text-[var(--appearance-text-muted)]">{t.agentItemContextReported}:</span>{' '}
            <time dateTime={String(item.created_at)}>{reportedAt}</time>
          </p>
        ) : null}
      </div>
    );
  };

  return (        <div data-r4m-agent-root="true" className="r4m-agent-workspace space-y-8 fade-in"><div className="grid grid-cols-1 gap-y-6 space-y-0 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-x-8">

          {/* UX-13 - AGENT WORKSPACE HEADER.
              Establishes WHERE the agent is and WHAT this page is for, in one
              calm band, before any operational content. It repeats no identity
              the DashboardShell header already shows, and it reads no data of
              its own: every figure below comes from the existing queue props. */}
          <section className="r4m-agent-header space-y-1 border-b border-[var(--appearance-border)] pb-5 lg:col-span-2">
            <p className="text-caption font-extrabold uppercase tracking-widest text-[var(--appearance-text-muted)]">
              {t.agentWorkspaceEyebrow}
            </p>
            <h1 className="text-section font-extrabold tracking-tight text-[var(--appearance-text-primary)]">
              {t.agentWorkspaceTitle}
            </h1>
            <p className="max-w-2xl text-body text-[var(--appearance-text-muted)]">
              {t.agentWorkspaceIntro}
            </p>

            {/* AGENT DASHBOARD BATCH 1 — "WHAT DO I DO FIRST?".
                The tiles below COUNT the work; this strip names the FIRST thing
                to open, so an agent who is not a power user does not have to
                rank three numbers before acting. It reads only the two queue
                props this Hub already renders - no new state, no second fetch,
                no new counter and no new business rule. When both queues are
                empty it says so plainly, because an empty queue is normal and
                must never read as a failure. */}
            <div className="r4m-agent-next-step mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-standard border border-[var(--appearance-border)] bg-[var(--appearance-surface-muted)] px-4 py-3">
              <span className="text-caption font-extrabold uppercase tracking-widest text-[var(--appearance-text-muted)]">
                {t.agentWorkflowLabel}
              </span>
              <span className="min-w-0 break-words text-body font-semibold text-[var(--appearance-text-primary)]">
                {props.expectedDropoffs.length > 0
                  ? t.agentNextStepDropoffs
                  : props.holdingPickups.length > 0
                    ? t.agentNextStepHandovers
                    : t.agentNextStepAllClear}
              </span>
            </div>
          </section>

          <nav aria-label="Agent workspace sections" className="r4m-agent-nav flex w-full flex-nowrap gap-2 border-b border-[var(--appearance-border)] pb-4 lg:sticky lg:top-6 lg:col-start-1 lg:row-start-2 lg:flex-col lg:items-stretch lg:gap-1 lg:border-b-0 lg:border-r lg:pb-1 lg:pr-3">
            {[
              ['agent-work-queue', 'Work Queue'],
              ['agent-handovers', 'Handovers'],
              ['agent-earnings', 'Earnings'],
              ['agent-payout-settings', 'Payout Settings'],
            ].map(([target, label]) => (
              <a
                key={target}
                href={`#${target}`}
                className="inline-flex min-h-[44px] shrink-0 items-center whitespace-nowrap rounded-small border border-[var(--appearance-border)] px-3 text-body font-semibold text-[var(--appearance-text-secondary)] transition-colors hover:bg-[var(--appearance-surface-muted)] hover:text-[var(--appearance-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--appearance-focus)] lg:w-full lg:justify-start"
              >
                {label}
              </a>
            ))}
          </nav>
          <div className="min-w-0 space-y-8 lg:col-start-2 lg:row-start-2">

          {/* UX-13 - OPERATIONAL SUMMARY.
              Answers "what needs me?" before anything else. Every tile is a REAL
              count of a real state in the two queues rendered below - nothing is
              manufactured for visual balance, and no new data source is read. */}
          <div className="r4m-agent-summary grid grid-cols-1 gap-4 sm:grid-cols-3">
              <StatCard
                icon={ClipboardList}
                label={t.agentNeedsAttention}
                value={actionQueueCount}
                description={t.agentNeedsAttentionHint}
              />
              <StatCard
                icon={PackageOpen}
                label={t.agentInCustody}
                value={props.holdingPickups.length}
                description={t.agentInCustodyHint}
              />
              <StatCard
                icon={Clock}
                label={t.agentWaitingOnOwner}
                value={waitingOnOwnerCount}
                description={t.agentWaitingOnOwnerHint}
              />
          </div>
          
          {props.actionSuccessMsg && (
            <div
              className="bg-[var(--appearance-surface-muted)] border border-[var(--appearance-success)] text-[var(--appearance-success)] px-4 py-3 rounded-standard flex items-center space-x-2 text-body font-semibold"
              role="status"
              aria-live="polite"
            >
              <CheckCircle size={18} className="shrink-0" aria-hidden={true} />
              <span>{props.actionSuccessMsg}</span>
            </div>
          )}

          {/* OPERATIONAL ERROR — PHASE 16.1 BATCH 3 (F-1 + A-1).
              This is the branch that was missing entirely. Four operator
              actions (reject drop-off, confirm viewing, confirm handover,
              camera start) and the drop-off code lookup used to write their
              failures to `authError`, which is rendered ONLY inside the
              signed-out card — so a signed-in agent saw the spinner stop and
              nothing else, with no way to learn that (for example) the owner's
              pickup code was wrong.

              `role="alert"` + `aria-live="assertive"` announce it immediately,
              and it sits in the same visual slot as the success message so both
              outcomes are unmistakable. Dismissible, because an agent retrying
              an action should not have to clear a stale failure first; it is
              also cleared automatically at the start of every operation. */}
          {props.operationError && (
            <div
              className="bg-[var(--appearance-surface-muted)] border border-[var(--appearance-danger)] text-[var(--appearance-danger)] px-4 py-3 rounded-standard flex items-start space-x-2 text-body font-semibold"
              role="alert"
              aria-live="assertive"
            >
              <AlertCircle size={18} className="shrink-0 mt-0.5" aria-hidden={true} />
              <span className="flex-1">{props.operationError}</span>
              <button
                type="button"
                onClick={() => props.setOperationError('')}
                aria-label={'Dismiss error'}
                className="shrink-0 text-[var(--appearance-danger)] hover:opacity-80 font-bold leading-none px-1"
              >
                ×
              </button>
            </div>
          )}

          {/* REFRESH FAILURE WHILE THE HUB IS ALREADY OPEN — F-5 / H-3.
              A re-fetch that fails after a successful load must not blank the
              Hub (the data in hand is still the last server truth) and must not
              claim a status change. It is reported here, in context. */}
          {props.queueError && (
            <div
              className="bg-[var(--appearance-surface-muted)] border border-[var(--appearance-warning)] text-[var(--appearance-warning)] px-4 py-3 rounded-standard flex items-start space-x-2 text-body font-semibold"
              role="alert"
              aria-live="assertive"
            >
              <AlertCircle size={18} className="shrink-0 mt-0.5" aria-hidden={true} />
              <span className="flex-1">
                {`Could not refresh: ${props.queueError}`}
              </span>
              <button
                type="button"
                onClick={props.retryQueue}
                aria-busy={props.queueLoading}
                // PROD BATCH 3 / P2-03: the retry action itself was the one real gap.
                // The error presentation was already correct (role="alert" +
                // aria-live="assertive", bilingual body and label), so no cosmetic
                // change was made there. But the control did not disable itself
                // while the refresh was in flight, so a rapid double-tap could fire
                // two queue reloads. `disabled` gives it the same double-submit
                // guard the shared Button applies via `loading`.
                disabled={props.queueLoading}
                className="shrink-0 underline font-bold disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {'Retry'}
              </button>
            </div>
          )}

          {/* Quick Confirmation Actions */}
          <div className="r4m-agent-quickactions grid grid-cols-1 md:grid-cols-2 gap-4">
            
            {/* Confirm finder dropoff */}
            <div className="r4m-agent-dropoffcard space-y-4 rounded-panel border border-[var(--appearance-border)] bg-[var(--appearance-surface)] p-5 shadow-raised">
              <div className="flex items-center gap-2 text-[var(--appearance-text-primary)]">
                <ShieldCheck size={ICON_SIZE.heading} className="text-accent-orange" aria-hidden={true} />
                <h3 className="text-caption font-extrabold uppercase tracking-widest">{t.confirmDropBtn}</h3>
              </div>
              <form onSubmit={props.handleLookupDropoff} className="flex gap-2">
                <input
                  type="text"
                  value={props.dropoffCodeInput}
                  onChange={(e) => props.setDropoffCodeInput(e.target.value)}
                  placeholder={t.enterDropCode}
                  aria-label={t.enterDropCode}
                  className="h-11 flex-1 rounded-standard border border-[var(--appearance-border)] bg-[var(--appearance-surface)] px-3 text-body font-mono text-[var(--appearance-text-primary)] placeholder:text-[var(--appearance-text-muted)] focus:border-[var(--appearance-focus)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--appearance-focus)] focus-visible:ring-offset-2"
                  required
                />
                <Button
                  type="submit"
                  variant="accent"
                  size="md"
                  className="shrink-0"
                  disabled={props.actionProcessing}
                  aria-busy={props.actionProcessing}
                >
                  {props.actionProcessing ? (
                    <Loader2 className="animate-spin" size={ICON_SIZE.ui} aria-hidden={true} />
                  ) : (
                    <span>{'Verify'}</span>
                  )}
                </Button>
              </form>
            </div>

            {/* Hub rules note */}
            <div className="r4m-agent-goldenrule space-y-1 rounded-standard border border-[var(--appearance-border)] bg-[var(--appearance-surface-muted)] p-5 text-small text-[var(--appearance-text-secondary)]">
              <span className="font-bold block">Hub Handover Golden Rule:</span>
              <span>Always visually match the name on the owner national ID against the document name on the system before typing collection codes! Incorrect handovers result in permanent agent suspension.</span>
            </div>
          </div>

          {/* Processing Queues */}
          {/* PHASE 16.1 BATCH 4B-1 (B5 / B6) - the queue header now carries a
              manual refresh control and a VISIBLE refreshing state. `retryQueue`
              is the SAME callback the queueError branch above already uses, so
              no polling, no second fetch loop, no new endpoint and no change to
              the queue projection were introduced; `queueLoading` was already
              owned by AgentView and is now simply visible while the Hub is
              healthy, instead of being exposed only through the error branch.
              The status line is a single polite live region that exists only
              while a refresh is in flight, so it announces once per refresh
              rather than on every render; it never hides the queue contents, so
              the agent keeps reading the last server truth while fresh data
              loads. */}
          <div id="agent-work-queue" className="space-y-6 scroll-mt-24">
            <div className="r4m-agent-queuehead flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-subsection font-extrabold text-[var(--appearance-text-primary)]">{t.agentQueue}</h2>
              <div className="flex items-center gap-3">
                {props.queueLoading && (
                  <span
                    role="status"
                    aria-live="polite"
                    className="flex items-center gap-1.5 text-small font-semibold text-[var(--appearance-text-muted)]"
                  >
                    <Loader2 className="animate-spin" size={ICON_SIZE.metadata} aria-hidden={true} />
                    <span>{t.agentQueueRefreshing}</span>
                  </span>
                )}
                <Button
                  variant="outline"
                  size="md"
                  onClick={props.retryQueue}
                  disabled={props.queueLoading}
                  aria-busy={props.queueLoading}
                >
                  <RefreshCw size={ICON_SIZE.ui} aria-hidden={true} />
                  <span>{t.agentQueueRefresh}</span>
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Drop-offs Queue */}
              <div className="space-y-3">
                <h3 className="text-caption font-extrabold uppercase tracking-widest text-[var(--appearance-text-muted)]">{t.expectedDropoffs} ({props.expectedDropoffs.length})</h3>
                {props.expectedDropoffs.length === 0 ? (
                  <EmptyState
                    icon={Inbox}
                    className="r4m-agent-empty"
                    title={t.agentDropoffsEmpty}
                    description={t.agentDropoffQueueEmptyExplain}
                  />
                ) : (
                  <div className="space-y-2">
                    {props.expectedDropoffs.map((item) => (
                      <article key={item.id} className="overflow-hidden rounded-panel border border-[var(--appearance-border)] bg-[var(--appearance-surface)] shadow-raised">
                        <div className="space-y-4 p-4 sm:p-5">
                          <div className="min-w-0">
                            <p className="font-mono text-body font-extrabold text-[var(--appearance-primary)] break-all">{itemReference(item)}</p>
                            <h4 className="mt-1 break-words text-heading font-extrabold text-[var(--appearance-text-primary)]">{itemHeading(item)}</h4>
                            <p className="mt-1 text-caption font-bold uppercase tracking-wide text-accent-orange">{t.agentDropoffQueueRole}</p>
                          </div>
                          <ItemMetadata item={item} />
                          <div className="border-t border-[var(--appearance-border)] pt-3">
                            <p className="mb-2 text-caption font-semibold text-[var(--appearance-text-muted)]">{t.agentWorkflowLabel}</p>
                            <p className="text-body font-semibold text-[var(--appearance-text-primary)]">{t.agentDropoffWorkflow}</p>
                          </div>
                          {props.rejectingItemId !== item.id && props.verifyingItemId !== item.id && (
                            <div className="flex flex-wrap gap-2">
                              {/* BATCH 1 (UX-02): stable, PER-ITEM trigger ids are
                                  the focus-return targets for the panels these
                                  actions open. Keying by item id means focus can
                                  never be returned to a different card's button
                                  when several items are queued. Attribute order
                                  keeps the pre-existing Button literals intact.
                                  Behaviour of both actions is unchanged. */}
                              <Button onClick={() => props.openVerificationPanel(item)} id={panelTriggerId(item.id, 'verify')}>{t.agentReview}</Button>
                              {/* BATCH 2 (UX-04): Review and Reject stay in the
                                  same row and in the same order, and both keep
                                  their existing handler and per-item focus-return
                                  id, but the destructive action is no longer
                                  flush against the normal one. A vertical rule
                                  separates them from `sm` up; below `sm` the
                                  wrapper takes the full width and right-aligns,
                                  so the destructive action drops to its own line
                                  instead of crowding Review on a 320px screen. */}
                              <span className="flex w-full items-center justify-end sm:w-auto sm:border-l sm:border-stone-200 sm:pl-3">
                              <Button variant="danger" size="md" id={panelTriggerId(item.id, 'reject')} onClick={() => {
                                props.setRejectingItemId(item.id);
                                props.setRejectionReason("Not a real item");
                                props.setRejectionCustomText("");
                              }}>{t.agentReject}</Button>
                              </span>
                            </div>
                          )}

                        {/* ITEM VERIFICATION — Original vs Verified. This is the
                            required review step before the item can be
                            physically approved; confirm-dropoff refuses to run
                            until it's completed (server-enforced). Batch B: the
                            panel body now lives in
                            components/agent/AgentVerificationPanel.tsx; the
                            render gate and every prop stay here. */}
                        {props.verifyingItemId === item.id && (
                          <AgentVerificationPanel
                            item={item}
                            t={t}
                            categories={props.categories}
                            verifyCategoryId={props.verifyCategoryId}
                            setVerifyCategoryId={props.setVerifyCategoryId}
                            verifyName={props.verifyName}
                            setVerifyName={props.setVerifyName}
                            verifyDocNumber={props.verifyDocNumber}
                            setVerifyDocNumber={props.setVerifyDocNumber}
                            verifyDescription={props.verifyDescription}
                            setVerifyDescription={props.setVerifyDescription}
                            verifyFoundArea={props.verifyFoundArea}
                            setVerifyFoundArea={props.setVerifyFoundArea}
                            verifyPhysicallyChecked={props.verifyPhysicallyChecked}
                            setVerifyPhysicallyChecked={props.setVerifyPhysicallyChecked}
                            verifyReason={props.verifyReason}
                            setVerifyReason={props.setVerifyReason}
                            verifyReasonDetail={props.verifyReasonDetail}
                            setVerifyReasonDetail={props.setVerifyReasonDetail}
                            verifyError={props.verifyError}
                             categoryProposalName={props.categoryProposalName}
                             setCategoryProposalName={props.setCategoryProposalName}
                             categoryProposalBusy={props.categoryProposalBusy}
                             categoryProposalMessage={props.categoryProposalMessage}
                             submitAgentCategoryProposal={props.submitAgentCategoryProposal}
                             setVerifyingItemId={props.setVerifyingItemId}
                            hasCorrections={props.hasCorrections}
                            handleSubmitVerification={props.handleSubmitVerification}
                            isItemBusy={isItemBusy}
                          />
                        )}

                        {/* Batch B: the rejection panel body now lives in
                            components/agent/AgentRejectionPanel.tsx; the render
                            gate and every prop stay here. */}
                        {props.rejectingItemId === item.id && (
                          <AgentRejectionPanel
                            item={item}
                            t={t}
                            rejectionReason={props.rejectionReason}
                            setRejectionReason={props.setRejectionReason}
                            rejectionCustomText={props.rejectionCustomText}
                            setRejectionCustomText={props.setRejectionCustomText}
                            setRejectingItemId={props.setRejectingItemId}
                            handleRejectDropoff={props.handleRejectDropoff}
                            isItemBusy={isItemBusy}
                          />
                        )}
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </div>

              {/* Handover / Pickups Queue */}
              <div id="agent-handovers" className="space-y-3 scroll-mt-24">
                <h3 className="text-caption font-extrabold uppercase tracking-widest text-[var(--appearance-text-muted)]">{t.holdingPickups} ({props.holdingPickups.length})</h3>
                {props.holdingPickups.length === 0 ? (
                  <EmptyState
                    icon={PackageOpen}
                    className="r4m-agent-empty"
                    title={t.agentHandoversEmpty}
                    description={t.agentHandoverQueueEmptyExplain}
                  />
                ) : (
                  <div className="space-y-3">
                    {props.holdingPickups.map((item) => (
                      <article key={item.id} className="overflow-hidden rounded-panel border border-[var(--appearance-border)] bg-[var(--appearance-surface)] shadow-raised">
                        <div className="space-y-4 p-4 sm:p-5">
                          <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                            <div className="min-w-0">
                              <p className="break-all font-mono text-body font-extrabold text-[var(--appearance-primary)]">{itemReference(item)}</p>
                              <h4 className="mt-1 break-words text-heading font-extrabold text-[var(--appearance-text-primary)]">{itemHeading(item)}</h4>
                              <p className="mt-1 text-caption font-bold uppercase tracking-wide text-accent-orange">{t.agentHandoverQueueRole}</p>
                            </div>
                            <Badge variant={claimBadgeVariant(item)} className="self-start whitespace-normal text-left">
                              {agentClaimBadge(item.associatedClaim?.status).label}
                            </Badge>
                          </div>
                          <ItemMetadata item={item} />

                        {/* PHASE 16.1 BATCH 4B-1 (B1) - HONEST pending_payment
                            PRESENTATION.
                            The queue projection CAN attach a claim in
                            `pending_payment`, but the Hub rendered nothing for
                            it beyond the badge: the agent was told a payment
                            exists and then given no explanation and no next
                            step. This states the two facts the agent actually
                            needs - the claim is waiting on the OWNER'S payment,
                            and the item therefore cannot be handed over yet.
                            It deliberately offers NO action: there is no agent
                            task here, the agent cannot take or confirm payment
                            manually, and the item may not be released. No
                            transition, no endpoint and no payment detail (no
                            amount, no reference, no phone) is exposed. */}
                        {item.associatedClaim?.status === 'pending_payment' && (
                          <p className="text-small text-[var(--appearance-text-muted)] font-medium text-left border-t border-[var(--appearance-border)] pt-3">
                            {t.agentPendingPaymentNote}
                          </p>
                        )}

                        {/* PHASE 16.1 BATCH 4B-1 (B2) - NO FALSE CLAIM-ABSENCE
                            CLAIM.
                            `associatedClaim` is absent BOTH when an item really
                            has no claim and when a claim exists in a status this
                            queue deliberately withholds, so the Hub must assert
                            neither. The badge above now reports only what the
                            queue actually sent ("No Claim Information"), and this
                            note adds the single fact that IS provable from the
                            projection: a claim the agent can act on is always
                            attached, so nothing shown here is actionable,
                            whatever the reason for the absence. It exposes no
                            withheld status and no claim detail. */}
                        {!item.associatedClaim && (
                          <p className="text-small text-[var(--appearance-text-muted)] font-medium text-left border-t border-[var(--appearance-border)] pt-3">
                            {t.agentNoClaimInfoNote}
                          </p>
                        )}

                        {/* PHASE 16.1 BATCH 3 (F-4) — TRUTHFUL INFORMATIONAL
                            STATE FOR A STATUS THE AGENT CANNOT ACT ON.
                            A disputed claim is neither payable nor handover-able;
                            a released one is finished. Both were previously
                            labelled "Awaiting Payment". Neither gets an invented
                            action — only an explanation, so the agent knows the
                            item must not leave the hub. */}
                        {(item.associatedClaim?.status === 'disputed' || item.associatedClaim?.status === 'released') && (
                          <p className="text-small text-[var(--appearance-text-muted)] font-medium text-left border-t border-[var(--appearance-border)] pt-3">
                            {item.associatedClaim.status === 'disputed'
                              ? ('This claim is under dispute review. Do NOT release the item — Return4me will contact you.')
                              : ('This claim is complete — the payout settlement is handled by Return4me.')}
                          </p>
                        )}

                        {/* If claim is awaiting physical agent confirmation, show verification action button */}
                        {item.associatedClaim?.status === 'awaiting_agent_confirmation' && (
                          <div className="border-t border-[var(--appearance-border)] pt-3 space-y-2">
                            <p className="text-small text-[var(--appearance-text-muted)] font-medium text-left">
                              {'The owner must travel to your station and visually verify this item is theirs.'}
                            </p>

                            {/* What the claimant said before ever seeing this item — compare it
                                against what they say in person now. This is the agent's real
                                evidence for a non-document item; it was being collected but
                                never shown here before. */}
                                                        <ClaimVerificationEvidence
                              answers={item.associatedClaim.security_answers}
                              identifyingDetails={item.associatedClaim.owner_identifying_details}
                            />

                            <Button
                              type="button"
                              variant="secondary"
                              size="md"
                              className="w-full"
                              onClick={() => props.handleConfirmViewing(item.associatedClaim.id)}
                              disabled={isItemBusy(item.associatedClaim.id)}
                              aria-busy={isItemBusy(item.associatedClaim.id)}
                            >
                              {isItemBusy(item.associatedClaim.id) ? (
                                <Loader2 className="animate-spin" size={ICON_SIZE.ui} aria-hidden={true} />
                              ) : (
                                <>
                                  <Eye size={ICON_SIZE.ui} aria-hidden={true} />
                                  <span>{'Confirm Owner Viewed & Verified Item'}</span>
                                </>
                              )}
                            </Button>
                          </div>
                        )}

                        {/* If claim is ready, show collection actions.
                            PHASE 16.1 BATCH 3 (F-2) — the dead "Enter Handover
                            Code (CLM-…)" text box that used to sit beside this
                            button is GONE. Nothing ever read it: the handover
                            requires the OWNER'S secret pickup code, which is
                            collected in the pickup-code dialog this button
                            opens. Keeping the field implied a second, different
                            handover code existed. */}
                        {item.associatedClaim?.status === 'escrow_held' && (
                          <div className="border-t border-[var(--appearance-border)] pt-3 space-y-2">
                            <p className="text-small text-[var(--appearance-text-muted)] font-medium text-left">
                              {'Payment is held. Ask the owner for their secret pickup code to complete the handover.'}
                            </p>
                            <Button
                              type="button"
                              variant="accent"
                              size="md"
                              className="w-full"
                              onClick={() => props.handleConfirmHandover(item.associatedClaim.id)}
                              disabled={isItemBusy(item.associatedClaim.id)}
                              aria-busy={isItemBusy(item.associatedClaim.id)}
                            >
                              {isItemBusy(item.associatedClaim.id) ? (
                                <Loader2 className="animate-spin" size={ICON_SIZE.ui} aria-hidden={true} />
                              ) : (
                                <span>{'Complete Handover'}</span>
                              )}
                            </Button>
                          </div>
                        )}
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </div>

            </div>
          </div>

          {/* BATCH 3 (UX-07) — OPERATIONAL WORK LEADS THE PAGE.
              The profile banner and the earnings card are IDENTITY and
              COMPENSATION information: useful, but static, and unchanged by
              anything the agent does on this screen. They used to render first,
              so an agent landing on the Hub saw a business card and a KES
              figure before the actual work waiting for them.

              The two queues now come first, in their established workflow order
              — Receive (drop-offs) before Release (pickups/handover) — and the
              identity/earnings block follows them. This is a PRESENTATION-ONLY
              reordering of two existing blocks inside the same wrapper:

                * no section was added, removed, duplicated, or re-authored;
                * no data, calculation, or API input changed (the banner still
                  reads agentProfile.*, the card still reads agentEarnings.*);
                * Receive/Release order is untouched;
                * the transient success/operational-error/queue-error banners
                  stay at the very top, because those are the messages the agent
                  must see immediately, and they render only when set.

              Ownership is unchanged: this component is still hook-free
              presentation over values owned by useAgentOperations. */}
          {/* AGENT DASHBOARD BATCH 1 — PAYOUT DETAILS AND EARNINGS NOW FORM ONE
              NAMED GROUP.
              UX-07 deliberately put the operational work above this block, and
              that decision stands: identity and compensation stay secondary to
              the queues. What was missing was a HEADING, so the block read as
              three unrelated panels stacked at the bottom of the page. The
              heading names the group and the intro sentence states the one
              distinction an agent must not get wrong - money already paid out is
              a different figure from money still awaiting settlement.
              This is copy plus structure only: the figures below still come from
              the server's agentEarnings projection, the payout block below is
              still read-only, and the wrapped markup is unchanged (its
              indentation is left as it was so the diff stays reviewable). */}
          <section id="agent-earnings" aria-labelledby="agent-payout-earnings-heading" className="space-y-4 scroll-mt-24">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <h2 id="agent-payout-earnings-heading" className="text-subsection font-extrabold text-[var(--appearance-text-primary)]">
                  {t.agentEarningsSectionTitle}
                </h2>
                <p className="max-w-2xl text-small text-[var(--appearance-text-muted)]">
                  {t.agentEarningsSectionIntro}
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={props.retryQueue}
                loading={props.queueLoading}
                loadingLabel="Refreshing earnings"
                aria-label="Refresh agent earnings and payout status"
              >
                {!props.queueLoading && <RefreshCw size={ICON_SIZE.metadata} aria-hidden="true" />}
                {'Refresh earnings'}
              </Button>
            </div>

          {/* Hub Profile Banner */}
          {/* Business photo uses the same owner-only, expiring URL as the self
              DTO. The work queues remain above this identity/compensation block. */}
          <section
            aria-label="Business profile"
            className="bg-primary-green text-white p-6 rounded-panel flex flex-col md:flex-row justify-between items-start md:items-center gap-4"
          >
            <div className="flex min-w-0 items-center gap-4">
              <div className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-standard border border-white/20 bg-white/10 text-heading font-extrabold text-white">
                <span aria-hidden="true">
                  {(props.agentProfile.business_name || 'Agent')
                    .trim()
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((part: string) => part.charAt(0))
                    .join('')
                    .toUpperCase()}
                </span>
                {props.agentProfile.shop_photo_url && (
                  <img
                    src={props.agentProfile.shop_photo_url}
                    alt={`${props.agentProfile.business_name} business`}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    onError={(event) => { event.currentTarget.hidden = true; }}
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                )}
              </div>
              <div className="min-w-0">
                <span className="bg-emerald-900/60 text-accent-orange border border-emerald-700 text-caption font-extrabold px-3 py-1 rounded-full uppercase tracking-wider inline-block mb-2">
                  Verified Return4me Partner Point
                </span>
                <h3 className="break-words text-subsection font-extrabold">{props.agentProfile.business_name}</h3>
                <p className="break-words text-white/70 text-small mt-0.5">{props.agentProfile.location_address}</p>
              </div>
            </div>
            <div className="bg-white/10 p-4 rounded-standard border border-white/10 text-right font-mono">
              <span className="text-caption text-white/70 block uppercase font-sans font-bold">Payout via {props.agentProfile.payout_method_type || "Till Number"}</span>
              <span className="text-body-large font-extrabold text-accent-orange">{maskPayoutDestinationForLog(props.agentProfile.mpesa_till_or_paybill)}</span>
            </div>
          </section>

          {props.documentsError && <div role="alert" className="rounded-standard border border-[var(--appearance-danger)] bg-[var(--appearance-surface)] px-4 py-3 text-small text-[var(--appearance-danger)]">{props.documentsError}</div>}
          {props.documentsSuccess && <div role="status" className="rounded-standard border border-[var(--appearance-success)] bg-[var(--appearance-surface)] px-4 py-3 text-small text-[var(--appearance-success)]">{props.documentsSuccess}</div>}
          {(!props.agentProfile.has_shop_photo || !props.agentProfile.has_id_document) && (
            <section className="space-y-3 rounded-panel border border-[var(--appearance-warning)] bg-[var(--appearance-surface)] p-5" aria-labelledby="agent-documents-heading">
              <div>
                <h3 id="agent-documents-heading" className="text-subsection font-bold text-[var(--appearance-text-primary)]">Complete your verification documents</h3>
                <p className="mt-1 text-small text-[var(--appearance-text-secondary)]">Your existing Agent approval remains active. Upload only the document(s) still missing from your profile.</p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {!props.agentProfile.has_id_document && (
                  <label className="block space-y-1 text-small font-semibold text-[var(--appearance-text-primary)]">National ID document photograph
                    <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => props.setIdDocumentFile(event.target.files?.[0] ?? null)} className="block w-full text-small" />
                    <span className="block text-caption font-normal text-[var(--appearance-text-muted)]">Clear and readable, maximum 5MB. Visible only to authorised reviewers.</span>
                  </label>
                )}
                {!props.agentProfile.has_shop_photo && (
                  <label className="block space-y-1 text-small font-semibold text-[var(--appearance-text-primary)]">Business or shop-front photograph
                    <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => props.setShopPhotoFile(event.target.files?.[0] ?? null)} className="block w-full text-small" />
                    <span className="block text-caption font-normal text-[var(--appearance-text-muted)]">Show the outside of your business, maximum 5MB.</span>
                  </label>
                )}
              </div>
              <Button type="button" onClick={props.uploadAgentDocuments} loading={props.documentsUploading} disabled={props.documentsUploading || (!props.shopPhotoFile && !props.idDocumentFile)}>
                <Upload size={ICON_SIZE.metadata} aria-hidden="true" /> {'Upload missing documents'}
              </Button>
            </section>
          )}

          {/* Total Earnings Card — your commission share after each escrow release.
              Issue B: this card shows the TWO settlement states separately, because
              a confirmed handover books an agent_payout row as PENDING and nothing is
              disbursed until the configured review window closes and all payout
              checks pass. Reporting only completed payouts made a real, owed
              payout look like KES 0 earned.

              Owned by the server: both figures come from agent_payout ledger rows
              for this agent's items (pending vs completed). Failed payouts are in
              neither. No payment timing changed — this is presentation of what the
              ledger already holds. */}
          <div className="bg-[var(--appearance-surface)] border border-[var(--appearance-border)] rounded-panel p-6 shadow-raised flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
            <div>
              <span className="text-caption font-extrabold uppercase tracking-widest text-[var(--appearance-text-muted)] block">
                {'Total Earned (your commission share)'}
              </span>
              <span className="text-section font-black text-[var(--appearance-primary)] tabular-nums block mt-1">
                {formatEarnings(props.agentEarnings?.totalEarned)}
              </span>
              {/* AGENT DASHBOARD BATCH 1 — AN UNREADABLE FIGURE EXPLAINS ITSELF.
                  formatEarnings already refuses to invent a number; this adds the
                  reason and the recovery step next to it, so a blank figure is
                  never mistaken for a zero. The guard is the shared
                  finite-number check, which means a genuine zero is still
                  readable and keeps the real zero value the ledger holds. Nothing
                  is summed, coerced or reconstructed here. */}
              {(!isFiniteNumber(props.agentEarnings?.totalEarned) ||
                !isFiniteNumber(props.agentEarnings?.pendingSettlementsCount) ||
                !isFiniteNumber(props.agentEarnings?.disputedSettlementsCount) ||
                !isFiniteNumber(props.agentEarnings?.reviewRequiredCount)) && (
                <span className="mt-1 block text-small font-semibold text-[var(--appearance-text-muted)]">
                  {t.agentEarningsUnavailableNote}
                </span>
              )}
            </div>
            {isFiniteNumber(props.agentEarnings?.completedPayoutsCount) && (
              <div className="bg-[var(--appearance-surface-muted)] text-[var(--appearance-success)] border border-[var(--appearance-border)] rounded-standard px-4 py-2 text-caption font-bold">
                {props.agentEarnings?.completedPayoutsCount} {'completed handovers paid out'}
              </div>
            )}
          </div>

          {/* Pending settlement — booked, not yet disbursed. Separate card so a
              figure that has NOT been paid is never presented as earnings. */}
          {isFiniteNumber(props.agentEarnings?.pendingSettlementsCount) && props.agentEarnings?.pendingSettlementsCount > 0 && (
            <div className="bg-[var(--appearance-surface-muted)] border border-[var(--appearance-border)] rounded-panel p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
              <div>
                <span className="text-caption font-extrabold uppercase tracking-widest text-[var(--appearance-text-muted)] block">
                  {'Pending payout (not yet provider-confirmed)'}
                </span>
                <p className="mt-1 text-small text-[var(--appearance-text-muted)]">
                  {'The system automatically approves and initiates eligible payouts after the configured review period, provided no dispute or hold is active.'}
                </p>
                <span className="text-subsection font-extrabold text-[var(--appearance-text-primary)] tabular-nums block mt-1">
                  {formatEarnings(props.agentEarnings?.pendingSettlementEarnings)}
                </span>
              </div>
              <div className="bg-[var(--appearance-surface)] text-[var(--appearance-text-primary)] border border-[var(--appearance-border)] rounded-standard px-4 py-2 text-caption font-bold">
                {props.agentEarnings?.pendingSettlementsCount} {'handovers awaiting settlement'}
              </div>
            </div>
          )}

          {isFiniteNumber(props.agentEarnings?.disputedSettlementsCount) && props.agentEarnings?.disputedSettlementsCount > 0 && (
            <div className="bg-[var(--appearance-surface-muted)] border border-[var(--appearance-border)] rounded-panel p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
              <div>
                <span className="text-caption font-extrabold uppercase tracking-widest text-[var(--appearance-warning)] block">
                  {'Payout on hold — claim under dispute review'}
                </span>
                <span className="text-subsection font-extrabold text-[var(--appearance-text-primary)] tabular-nums block mt-1">
                  {formatEarnings(props.agentEarnings?.disputedSettlementEarnings)}
                </span>
                <p className="mt-1 text-small text-[var(--appearance-text-muted)]">
                  {'This amount is not paid and is excluded from the normal pending-settlement figure until the dispute is resolved.'}
                </p>
              </div>
              <div className="bg-[var(--appearance-surface)] text-[var(--appearance-text-primary)] border border-[var(--appearance-border)] rounded-standard px-4 py-2 text-caption font-bold">
                {props.agentEarnings?.disputedSettlementsCount} {'payouts on hold'}
              </div>
            </div>
          )}

          {isFiniteNumber(props.agentEarnings?.reviewRequiredCount) && props.agentEarnings?.reviewRequiredCount > 0 && (
            <div className="bg-[var(--appearance-surface-muted)] border border-[var(--appearance-border)] rounded-panel p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
              <div>
                <span className="text-caption font-extrabold uppercase tracking-widest text-[var(--appearance-warning)] block">
                  {'Payout needs Return4me review'}
                </span>
                <span className="text-subsection font-extrabold text-[var(--appearance-text-primary)] tabular-nums block mt-1">
                  {formatEarnings(props.agentEarnings?.reviewRequiredEarnings)}
                </span>
                <p className="mt-1 text-small text-[var(--appearance-text-muted)]">
                  {'These rows have an unresolved provider outcome or a claim/ledger mismatch. Return4me must reconcile them before another payout attempt; they are not counted as paid.'}
                </p>
              </div>
              <div className="bg-[var(--appearance-surface)] text-[var(--appearance-text-primary)] border border-[var(--appearance-border)] rounded-standard px-4 py-2 text-caption font-bold">
                {props.agentEarnings?.reviewRequiredCount} {'payouts requiring review'}
              </div>
            </div>
          )}
          </section>

          </div>
        </div></div>
  );
}
