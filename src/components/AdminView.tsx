import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { translations } from '../types';
// PART C — the category form previews the finder/agent/platform split with the
// SAME authoritative engine the server uses, so the numbers an admin sees in
// the console are the numbers the claim will actually be priced from.
import { computeRecoveryFee, resolveItemLockedPricing } from '../services/feeEngine';
import { CATEGORY_PAYOUT_PERCENTAGES, calculateCategoryPayoutSplit, deriveCategoryFeeComponents } from '../services/categoryPayouts';
// STAGE 3B-3 — the SAME pure reason policy the server enforces. Imported rather
// than restated so the operator's inline verdict and the server's 400 can never
// disagree about what a valid reason is.
import { validateAdminAssignmentReason } from '../config/adminAssignmentReasonPolicy';
// STAGE 3B-6A — the console's service-geography editor builds its options from
// the ONE canonical county dataset and the ONE administrative-unit registry.
// This component keeps no county list and no sub-county list of its own, and the
// label it renders comes from the same helper the server's response uses.
import { countiesByUxGroup } from '../config/kenyaCounties';
import { administrativeUnitsForCounty } from '../config/kenyaAdministrativeUnits';
// STAGE 3B-6A/D — the geography helpers the console shares with the server:
// `describeGeographyLabel` renders a stored service area, and
// `assessAssignmentGeography` is the SAME assessment the server applies, so the
// console's warning and the server's 409 cannot disagree about a county mismatch.
import { assessAssignmentGeography, describeGeographyLabel } from '../services/agentGeography';
// STAGE 3B-6D — the candidate projection: the server's eligibility verdict, the
// county/sub-county relationship to THIS item, an honest distance (or the words
// that say there is none) and the matcher's own deterministic ordering. Pure —
// it assigns nothing and forms no second opinion about eligibility.
import {
  buildAssignmentCandidates,
  describeAssignmentCandidate,
  excludedAssignmentCandidates,
  findAssignmentCandidate,
  selectableAssignmentCandidates,
} from '../services/adminAssignmentCandidates';
// PROGRAMME 1 — the sidebar's icons come from the nav registry
// (admin/shell/adminNavRegistry.ts) through `item.icon`; the lucide list below is
// what this file draws itself.
import { ShieldCheck, BarChart2, Users, FileCheck, HelpCircle, Loader2, ArrowRight, AlertTriangle, RefreshCw, CheckCircle, ShieldAlert, Copy, Package, PackageSearch, ClipboardList, FileSearch, X, ScrollText, BellRing, Menu } from 'lucide-react';
// BATCH 1 (shared admin visual language) — the console reuses the SAME design
// system every other surface uses. These are presentation primitives only:
// they hold no data, make no requests and change no behaviour.
import Button from './ui/Button';
import Badge from './ui/Badge';
import Banner from './ui/Banner';
import EmptyState from './ui/EmptyState';
import Spinner from './ui/Spinner';
import Textarea from './ui/Textarea';
import Select from './ui/Select';
import Input from './ui/Input';
import StatCard from './ui/StatCard';
// UX-15A/B — the UX-01 icon ladder, exported from the shared foundation, so the
// authenticated states and the console chrome size every icon from one place.
import { ICON_SIZE } from './ui';
// P1-01: the refund reconciliation confirmation uses the SHARED modal, which
// already provides focus trapping, Escape-to-cancel, focus restoration and
// aria-modal semantics. No second dialog component was introduced.
import Modal from './ui/Modal';
// UX-15H — the image lightbox keeps its own specialized presentation (see the
// audit comment above the viewer itself), but it adopts the SAME overlay
// mechanism the shared `Modal` uses — a portal to `document.body` — and the
// SAME focus-trap util (`utils/modalFocus.ts`), so the codebase still has
// exactly one portal target and exactly one focus trap.
import { createPortal } from 'react-dom';
import { trapModalFocus } from '../utils/modalFocus';
// Phase 6F — Claims Administration lives in its own module so this view stays
// integration/navigation only. The Claims surface is read-only and talks to the
// 6E API through that module; it never imports the database or the DTO layer.
import ClaimsAdministration from './admin/claims/ClaimsAdministration';
import { filterAdminAgents, hasUsableCoordinates } from './admin/agents/agentDirectory';
// STEP 8 (GROUP H - item 7) — the drawn Agent Hub board: the six-column hub
// table and the panel beside it. Both are presentation only; every decision
// control still calls the handler this file already owns.
import AgentHubTable from './admin/agents/AdminAgentHubTable';
import AdminAgentHubDetail from './admin/agents/AdminAgentHubDetail';
import { agentHubRowWindowText, paginateAgentHubRows } from './admin/agents/agentHubBoard';
import FoundItemsTable from './admin/foundItems/AdminFoundItemsTable';
import AdminFoundItemsDetail from './admin/foundItems/AdminFoundItemsDetail';
import {
  FOUND_ITEMS_QUICK_FILTERS,
  foundItemHasActiveFilters,
  foundItemMatchesQuick,
  foundItemQueueTiles,
  foundItemsRowWindowText,
  paginateFoundItems,
  summarizeFoundItems,
  type FoundItemQuickFilter,
} from './admin/foundItems/foundItemsBoard';
import AdminKpiStrip from './admin/shared/AdminKpiStrip';
// STEP 12 (GROUP H - item 11) — the drawn Manual Review board: the six-column
// flagged-items table with its footer pager, and the panel beside it. Both are
// presentation only; the record page below them is the SAME form this tab already
// rendered, and every action still calls the handler this file owns.
import ManualReviewTable from './admin/manualReview/AdminManualReviewTable';
import AdminManualReviewDetail from './admin/manualReview/AdminManualReviewDetail';
import {
  MANUAL_REVIEW_PERIODS,
  MANUAL_REVIEW_QUICK_FILTERS,
  filterReviewRows,
  paginateReviewRows,
  reviewHasActiveFilters,
  reviewQueueTiles,
  reviewRowWindowText,
  summarizeReviewQueue,
  type ManualReviewPeriod,
  type ManualReviewQuickFilter,
} from './admin/manualReview/manualReviewBoard';


// PHASE 11A: read-only lost-report visibility for administrators.
import LostReportsAdministration from './admin/lostReports/LostReportsAdministration';
// BATCH 2 — the rows BEHIND this overview's "Unresolved Payouts" figure. A
// disclosed panel, not a tab: the overview already states the count, and this is
// read only when an operator asks to see which rows it is counting.
import PayoutReconciliationPanel, { PAYOUT_RECONCILIATION_PANEL_ID } from './admin/payouts/PayoutReconciliationPanel';
// BATCH 3 — the Overview's metric read-out rules (currency/count formatting and
// payload validation), as ONE pure, React-free module. The cards below render
// through it, and `fetchDashboardData` validates with it before anything is
// rendered, so an incomplete payload can neither crash this tab nor be shown as
// a figure it is not.
import {
  formatKesAmount,
  formatMetricCount,
  isReportedNumber,
  readOverviewStats,
} from './admin/dashboard/adminOverviewMetrics';
// STAGE 4B — THE OVERVIEW'S FOUR ZONES. Each is a contained, presentation-only
// component that receives the read-only dashboard payload and a navigation
// callback through props; none of them fetches, writes or decides anything.
// AdminView keeps sole ownership of the dashboard request (with its coalescing
// and sequence-number guard), the stale/retry behaviour, the dashboard data
// state, the active-tab routing and every permission check.
import OverviewStatusStrip from './admin/dashboard/OverviewStatusStrip';
import OverviewDashboardHeader from './admin/dashboard/OverviewDashboardHeader';
import OverviewAttentionZone from './admin/dashboard/OverviewAttentionZone';
import OverviewMoneyZone from './admin/dashboard/OverviewMoneyZone';
import OverviewActivityZone from './admin/dashboard/OverviewActivityZone';
// §10 — the console states who is signed in, using ONLY the claims the
// authenticated session actually carries. The helper decodes a display label and
// never returns the token itself (see src/services/adminSession.ts).
import { readAdminSessionIdentity, adminIdentityLabel } from '../services/adminSession';
// P14A (P14-05) — the ONE authoritative vocabulary for a category's
// public-recognition masking style. The console offers exactly these values (it
// never re-types the list), and the admin category routes validate against it.
import { PUBLIC_CLUE_STYLES } from '../services/publicRecognition';
// BATCH 2 (2FA enrollment UX) — the QR code is generated LOCALLY in the browser
// from the `otpauthUrl` the server already returned. `qrcode.react` renders a
// React SVG into the existing tree: no canvas, no `dangerouslySetInnerHTML`, no
// external request, no tracking — so the provisioning secret never leaves this
// component's memory.
import { QRCodeSVG } from 'qrcode.react';
// D-2B-B BATCH 2 — the console's in-flight action state is ONE pure, React-free
// value (components/admin/consoleActionState.ts), so several actions can be in
// flight at once without one clearing another's marker — and starting the same
// action twice is refused rather than sent twice. The payout confirmation it
// drives is ONE presentational component, so the step an administrator actually
// sees can be rendered and asserted, not merely pattern-matched.
import {
  NO_CONSOLE_ACTIONS,
  isActionInFlight,
  isPayoutConfirmationOpenFor,
  pauseScopeActionKey,
  itemReviewActionKey,
  SOCIAL_PUBLISHING_PAUSE_ACTION_KEY,
  settlementApprovalActionKey,
  settlementInitiateActionKey,
  settlementApproveAndPayActionKey,
  legacySettlementReleaseActionKey,
  reduceConsoleActions,
} from './admin/consoleActionState';
import type { ConsoleActions, ConsoleActionEvent } from './admin/consoleActionState';
import SettlementPayoutConfirmation from './admin/settlement/SettlementPayoutConfirmation';
import SettlementApproveAndPayConfirmation from './admin/settlement/SettlementApproveAndPayConfirmation';
// PHASE 3 — the read-only readiness checklist and the ledger presentation
// helpers (icons + truthful status labels; no ledger semantics change).
import SettlementReadinessChecklist, {
  type SettlementReadinessView,
} from './admin/settlement/SettlementReadinessChecklist';
// STEP 5 (GROUP H — item 3, Ledger) — the drawn Ledger board's contained
// surfaces. The transactions card owns its own filter, page and drawer state and
// reads the rows this console already loaded; the strip above the settlement
// queue states counts the settlement classifier already publishes. Neither makes
// a request and neither changes a stored value.
import LedgerTransactions from './admin/ledger/LedgerTransactions';
import LedgerQueueSummary from './admin/ledger/LedgerQueueSummary';
// STEP 6 (GROUP H — item 4, Disputes & Refunds) — the drawn dispute board. The
// workspace owns only the view state an operator drives (filters, page, open case)
// over the dispute rows this console already loaded, so opening a case or filtering
// the table issues no request. The DECISION block stays in THIS file, passed to it
// as `renderCaseBody`, because this file owns `handleResolveDispute` and
// `fetchDisputeEvidence` — the guarded controls do not move away from their guards.
import DisputesWorkspace from './admin/disputes/DisputesWorkspace';
import { disputeClaimantRoleLabel, disputeClaimantRoleShort } from './admin/disputes/disputeCases';
// BATCH B0 — modern shell chrome (sidebar groups + contextual top bar). These
// are presentation components only: they hold no data, make no requests and
// change no behaviour. The nav registry mirrors the ten existing sections so
// the shell cannot invent or drop a section — and since AD1 it is also the ONE
// owner of each section's page-level title + description, which this file used
// to keep in a second table of its own.
import AdminTopBar from './admin/shell/AdminTopBar';
import AdminSnapshotFreshness from './admin/shared/AdminSnapshotFreshness';
import SocialPublicationMonitor from './admin/social/SocialPublicationMonitor';
import AdminNavGroupLabel from './admin/shell/AdminNavGroupLabel';
import { ADMIN_NAV_GROUPS, ADMIN_SECTION_IDS, describeAdminSectionCopy } from './admin/shell/adminNavRegistry';
// STAGE 3B — the shared admin shell surfaces. `AdminSidebar` is the desktop
// (lg+) column and its collapse rail; `MobileDrawer` is the sub-lg navigation
// drawer. Both are presentation only: neither holds data, makes a request, nor
// decides a permission. They render the SAME destination set the console
// already had, and picking one calls the console's existing `setActiveTab`.
import { AdminSidebar, MobileDrawer } from './admin/shell';
import type { AdminSectionId } from './admin/shell/adminNavRegistry';
import { ADMIN_MOBILE_DRAWER_ID } from './ui/adminTokens';
// PROGRAMME 1 — the two sections this batch adds, each a READ-ONLY surface over
// an endpoint that already exists:
//   * Payout Integrity (WS1/WS2/WS5) reads the agent rows of the dashboard
//     payload already in hand (payout_eligibility, pending_earnings) plus the
//     Batch 2 unresolved-payout disclosure, whose rows come from
//     GET /api/admin/payout-reconciliation.
//   * Audit Log (WS4) reads GET /api/admin/audit-logs — a bounded, newest-first
//     window. Nothing on either surface can write, retry or delete anything.
import PayoutIntegrityWorkspace from './admin/payouts/PayoutIntegrityWorkspace';
// ONE-TIME SECOND-ADMIN PROVISIONING (Administrator Management) — a
// self-contained card over POST /api/admin/provision-admin (the backend from
// 6af77c2). It takes the console's session token as a prop, mints no session
// for the account it creates, and removes itself once the server says the
// one-time gate is closed. See components/admin/security/AdministratorManagementPanel.tsx
// and services/adminProvisionAdminApi.ts.
import AdministratorManagementPanel from './admin/security/AdministratorManagementPanel';
import {
  describePayoutIntegritySourceSentence,
  readPayoutIntegrityHubRow,
  readPayoutIntegrityHubs,
  readPayoutIntegritySourceState,
  summarizePayoutIntegrity,
} from './admin/payouts/payoutIntegrityPresentation';
import AuditLogPanel from './admin/audit/AuditLogPanel';
// BATCH A2 / STAGE 3C — the Notification Outbox panel. N9 wrote and registered it
// but never mounted it, so its destination led nowhere. Stage 3C mounts the
// EXISTING panel — no second table, no second API client, no second heading — and
// gives it nothing but the session token: the panel owns its own bounded read,
// its filters, its confirmation dialog and its post-attempt re-read. Mounting it
// sends nothing: a delivery is retried only after an operator confirms one row.
import NotificationOutboxPanel from './admin/notifications/NotificationOutboxPanel';
import AdminWebhookDeliveriesPanel from './admin/payments/AdminWebhookDeliveriesPanel';
import StrandedItemsQueueSection from './admin/stranded/StrandedItemsQueueSection';
import AgentPayoutDestinationChangesPanel from './admin/payouts/AgentPayoutDestinationChangesPanel';
import {
  canInitiateSettlementPayout,
  fetchSettlementReadiness,
  settlementReadinessDependencyKey,
} from './admin/settlement/settlementReadiness';

// P14A (P14-05) — human-readable labels for the canonical masking styles. Keyed
// by the values in PUBLIC_CLUE_STYLES (the single source); an unmapped value
// falls back to its raw enum name, so a style added to the service can never
// silently vanish from this select.
const PUBLIC_CLUE_STYLE_LABELS: Record<string, string> = {
  none: 'None — never publish a document-number clue',
  national_id: 'National ID — first 2 characters (e.g. 12******)',
  passport: 'Passport — first character only (e.g. A*******)',
  driving_licence: 'Driving licence — first character only (e.g. K*******)',
  card: 'Card — last 4 digits only (e.g. •••• 4821)',
  generic: 'Generic — first character only (e.g. X********)',
};

// BATCH 2 (2FA enrollment UX) — the QR presentation values. Kept OUT of the JSX
// so the code size is a named value rather than a magic literal, and the margin
// is the QR specification's own 4-module quiet zone. Colours stay at the
// library defaults (black on white): maximum scanner contrast in BOTH themes,
// and no palette literal is introduced into the console source.
const TWO_FA_QR_SIZE = 192;
const TWO_FA_QR_MARGIN = 4;

interface AdminViewProps {
  token: string | null;
  setToken: (token: string | null) => void;
  /**
   * PHASE 16.1 BATCH 1A — invoked AFTER a category lifecycle mutation actually
   * succeeds (create, update, activate/deactivate, delete).
   *
   * WHY: the public/reference category list lives in App (it feeds the homepage
   * explorer and the Finder/Owner selects) and App fetches it once per mount.
   * Without this callback an administrator could create a category, return to
   * the homepage, and still see the pre-creation list until a full page reload.
   *
   * The console keeps its OWN local category state (needed for admin item
   * correction) and continues to refresh that directly; this callback exists only
   * to synchronise the App-level list, so no global store is introduced. It is
   * fired only on a successful mutation — never on a failed one — and is never
   * fired for an unrelated admin operation.
   */
  onCategoriesChanged?: () => void;
}

// Presentational panel for ONE claimant in a dispute.
//
// Everything rendered here comes from the API: the claimant's claim id, phone,
// claim status and whether escrow was actually paid. There is no hard-coded
// sample data anywhere in this panel, and no evidence is ever invented — when
// the on-demand evidence endpoint has not been called, returns nothing, or
// fails, this panel says exactly that.
//
// Evidence is matched to the claimant by claim_id (never by array position).
function DisputeClaimantPanel({
  claimant,
  evidenceState,
  roleLabel,
  isWinner,
  onViewPhoto,
}: {
  claimant: { role: string; claim_id: string; owner_phone: string | null; claim_status: string | null; has_paid_escrow: boolean };
  evidenceState?: { loading: boolean; error: string | null; items: any[] | null };
  roleLabel: string;
  isWinner: boolean;
  onViewPhoto: (url: string) => void;
}) {

  const ownEvidence = Array.isArray(evidenceState?.items)
    ? evidenceState!.items.filter((ev: any) => ev?.claim_id === claimant.claim_id)
    : [];

  return (
    <div className={`border rounded-2xl p-4 space-y-2 ${isWinner ? 'border-status-success-border bg-status-success-surface/40' : 'border-[var(--appearance-border)] bg-[var(--appearance-surface-muted)]'}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-caption font-extrabold text-[var(--appearance-text-muted)] uppercase tracking-widest">{roleLabel}</span>
        {isWinner && (
          <Badge variant="success">
            {'Awarded'}
          </Badge>
        )}
      </div>

      <div className="text-caption text-[var(--appearance-text-muted)] space-y-0.5">
        <p>
          <span className="text-[var(--appearance-text-muted)]">{'Phone'}:</span>{' '}
          <b className="text-[var(--appearance-text-primary)]">{claimant.owner_phone || ('not recorded')}</b>
        </p>
        <p>
          <span className="text-[var(--appearance-text-muted)]">Claim:</span>{' '}
          <span className="font-mono font-bold text-[var(--appearance-text-primary)]">{claimant.claim_id || ('not recorded')}</span>
        </p>
        <p>
          <span className="text-[var(--appearance-text-muted)]">{'Claim status'}:</span>{' '}
          <b className="text-[var(--appearance-text-primary)]">{claimant.claim_status || ('unknown')}</b>
        </p>
        <p>
          <span className="text-[var(--appearance-text-muted)]">{'Escrow paid'}:</span>{' '}
          <b className="text-[var(--appearance-text-primary)]">{claimant.has_paid_escrow ? ('Yes') : ('No')}</b>
        </p>
      </div>

      <div className="border-t border-[var(--appearance-border)] pt-2 space-y-1">
        <span className="text-caption font-extrabold text-[var(--appearance-text-muted)] uppercase tracking-widest block">
          {'Submitted evidence'}
        </span>
        {!evidenceState ? (
          <p className="text-caption text-[var(--appearance-text-muted)]">{'Not loaded yet.'}</p>
        ) : evidenceState.loading ? (
          <p className="text-caption text-[var(--appearance-text-muted)]" aria-busy="true">{'Loading evidence…'}</p>
        ) : evidenceState.error ? (
          <p className="text-caption text-status-danger">
            {'Evidence could not be loaded: '}{evidenceState.error}
          </p>
        ) : ownEvidence.length === 0 ? (
          <p className="text-caption text-[var(--appearance-text-muted)]">{'No evidence available.'}</p>
        ) : (
          <ul className="space-y-2">
            {ownEvidence.map((ev: any) => (
              <li key={ev.id} className="bg-[var(--appearance-surface)] border border-[var(--appearance-border)] rounded-xl p-2 space-y-1">
                <p className="text-caption text-[var(--appearance-text-muted)]">
                  {ev.created_at ? new Date(ev.created_at).toLocaleString() : ''}
                </p>
                {ev.evidence_text && (
                  <p className="text-caption text-[var(--appearance-text-primary)] whitespace-pre-wrap break-words">{ev.evidence_text}</p>
                )}
                {ev.evidence_photo_url && (
                  // The opener is a real button, exactly like the console's other
                  // three photo openers (the shop-photo and ID-document
                  // disclosures and the item thumbnail): a pointer target that an
                  // admin can also reach with Tab and fire with Enter or Space.
                  // Until the UX-15 closure audit this was the one lightbox
                  // trigger with no keyboard route at all — the image was the
                  // click target and nothing else.
                  <div
                    onClick={() => onViewPhoto(ev.evidence_photo_url)}
                    className="cursor-zoom-in"
                    role="button"
                    tabIndex={0}
                    aria-label={'View evidence photograph full-size'}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onViewPhoto(ev.evidence_photo_url);
                      }
                    }}
                  >
                    <img
                      src={ev.evidence_photo_url}
                      alt={'Evidence photograph submitted with this claim'}
                      referrerPolicy="no-referrer"
                      className="w-full max-h-40 object-contain rounded-lg border border-[var(--appearance-border)]"
                    />
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// B1 — THE OVERVIEW'S "NEEDS ATTENTION" QUEUE CARD moved to
// components/admin/dashboard/OverviewAttentionZone.tsx in STAGE 4B, together with
// the panel that renders it and the queue it belongs to. It is presentation only
// and holds no data, so nothing about it belongs in this file: AdminView keeps
// the fetch, the routing and the state, and the zone renders what it is given.
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// D-2B-B — A REFUSED PAYOUT INITIATION IS EXPLAINED BY THE SERVER, NOT GUESSED.
//
// POST /api/admin/claims/:id/settlement/initiate decides eligibility itself and
// answers a refusal with 409 { error, reasons: string[] }, where each entry names
// the durable condition that was not met ('no_durable_approval',
// 'settle_at_not_elapsed', 'not_in_pending_settlement:<status>', …). Those
// reasons ARE the server's account of its own decision, so they are surfaced
// verbatim next to its message: the browser must never translate a refusal into
// a plausible-sounding sentence of its own. A body without `reasons`
// (400 / 403 / 404 / 500) falls back to the server's own message, unchanged.
// ---------------------------------------------------------------------------
function settlementRefusalMessage(data: any, fallback: string): string {
  // PHASE 3 — prefer the server's actionable operator message and stable code;
  // fall back to its error text only when the richer fields are absent.
  const message =
    typeof data?.operator_message === 'string' && data.operator_message
      ? data.operator_message
      : typeof data?.error === 'string' && data.error
        ? data.error
        : fallback;
  const reasons: string[] = Array.isArray(data?.reasons)
    ? data.reasons.filter((reason: any) => typeof reason === 'string' && reason.length > 0)
    : [];
  const reasonCode = typeof data?.reason_code === 'string' && data.reason_code ? data.reason_code : '';
  const nextAction = typeof data?.next_action === 'string' && data.next_action ? data.next_action : '';
  const parts = [
    reasonCode ? `code: ${reasonCode}` : '',
    ...reasons,
    nextAction ? `next: ${nextAction}` : '',
  ].filter((part) => part.length > 0);
  return parts.length > 0 ? `${message} (${parts.join('; ')})` : message;
}

// ---------------------------------------------------------------------------
// MONEY-IN-FLIGHT READ-OUT HELPERS (Batch 1)
//
// A number the server did NOT send is not zero, and it must never be rendered as
// one. On a financial overview that distinction is the whole point: an operator
// must never have to wonder whether a figure is a fact or a missing value. These
// helpers make it structural rather than a matter of discipline:
//
//   * a finite number -> the figure, exactly as the server computed it;
//   * anything else   -> an em dash, i.e. "this build did not report it".
//
// The payload's own failure path is separate and already exists: a failed, 401 or
// non-JSON dashboard fetch sets `dataError` and the Overview is not rendered at
// all (see fetchDashboardData). This guards the narrower, more insidious case of
// a server that answers 200 but does not carry the field.
// ---------------------------------------------------------------------------
// BATCH 3 — the two Batch 1 helpers keep their names (the Money-in-flight cards
// call them and Batch 1's tests pin them), but their bodies now DELEGATE to the
// one Overview read-out module. Before this, money on this screen was formatted
// three different ways; a figure is now formatted by exactly one rule, and a
// figure this server build did not report is an em dash in every case.
function inFlightAmountLabel(value: unknown): string {
  return formatKesAmount(value).text;
}

function inFlightCountLabel(value: unknown): string {
  return formatMetricCount(value).text;
}

function isReported(value: unknown): boolean {
  return isReportedNumber(value);
}

/**
 * STAGE 3B — the sections the console can actually render, in the registry's
 * order (overview → money → operations → configuration).
 *
 * The registry (`ADMIN_NAV_GROUPS`) owns a section's id, label, icon and heading
 * copy. STAGE 3C closed the last gap between that registry and this console: the
 * `notifications` destination N9 had already registered is now MOUNTED, so the
 * wired list below is the registry's list and nothing is filtered out. Before
 * that, rendering a drawer entry for it would have put a control on screen whose
 * only effect was to set state nothing rendered, so the drawer was given the
 * intersection instead. This list is the `activeTab` union below, spelled out
 * once, and `notificationOutboxWiring.test.ts` pins the two together.
 */
const WIRED_ADMIN_SECTIONS: readonly AdminSectionId[] = [
  'stats',
  'claims',
  'ledger',
  'disputes',
  'payouts',
  'webhook_deliveries',
  'agents',
  'found_items',
  'stranded_items',
  'lost_reports',
  'review',
  'notifications',
  'social',
  'categories',
  'strikes',
  'security',
  'audit',
];

export default function AdminView({ token, setToken, onCategoriesChanged }: AdminViewProps) {
  const t = translations.en;
  // B0 FIX — the console is fixed-English (translations.en above); this is the
  // same literal the bilingual nav label already expected, so the pinned
  // `lang === 'en' ? ...` contract holds without new language state. (AD1 removed
  // the AdminTopBar prop that carried the same literal: it was the only other
  // reader and it decided nothing.)
  const lang = 'en' as const;
  // BATCH 2 — the file's own bilingual shorthand (see DisputeClaimantPanel),
  // used by the 2FA enrollment UX below so its long English/Swahili strings stay
  // readable in JSX.


  // §10 — the active administrator, derived from the session on every render so
  // it follows a login, a refresh and a sign-out. Display-only: it makes no
  // authorisation decision (the server does that on every request).
  const adminIdentity = readAdminSessionIdentity(token);
  const adminLabel = adminIdentityLabel(adminIdentity);

  // Passcode verification states
  const [username, setUsername] = useState('');
  const [passcode, setPasscode] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  // Dashboard Stats & Lists states
  // PROGRAMME 1 — the two sections this batch adds are part of the console's
  // own section state: `payouts` (Payout Integrity, WS1/WS2/WS5) and `audit`
  // (Audit Log, WS4). Both ids exist in the shared nav registry, so the sidebar,
  // the top bar and this state cannot disagree about what a section is called.
  const readAdminSection = (): AdminSectionId => {
    if (typeof window === 'undefined') return 'stats';
    const requested = new URLSearchParams(window.location.search).get('section');
    return requested && ADMIN_SECTION_IDS.includes(requested as AdminSectionId)
      ? requested as AdminSectionId
      : 'stats';
  };
  const [activeTab, setActiveTabState] = useState<AdminSectionId>(readAdminSection);
  // The URL remembers only a closed, public section id. This is navigation
  // state, never an authorization input: the console's existing token, role,
  // passcode and 2FA gates remain the only access controls.
  const setActiveTab = (section: AdminSectionId) => {
    setActiveTabState(section);
    if (typeof window === 'undefined' || window.location.pathname !== '/console') return;
    const params = new URLSearchParams();
    if (section !== 'stats') params.set('section', section);
    const query = params.toString();
    const target = `/console${query ? `?${query}` : ''}`;
    if (target !== `${window.location.pathname}${window.location.search}`) {
      window.history.pushState(window.history.state, '', target);
    }
  };
  useEffect(() => {
    const onPopState = () => setActiveTabState(readAdminSection());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);
  // STAGE 3B — shell state. Two INDEPENDENT booleans on purpose: collapsing the
  // desktop rail must never open or close the mobile drawer, and closing the
  // drawer must never expand or collapse the rail. Neither is persisted and
  // neither is sent to the server — they are pure presentation.
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [dashboardData, setDashboardData] = useState<any | null>(null);
  const [dashboardLoading, setDashboardLoading] = useState(false);
  // Guards against duplicate concurrent /api/admin/dashboard fetches (e.g. the
  // login-time fetch overlapping a refetch triggered by entering the Agents tab
  // while a request is already in flight). fetchDashboardData() returns early if
  // a fetch is already running; the flag is cleared in its finally block.
  const dashboardFetchInFlightRef = useRef(false);
  // BATCH 3 — ordering and coalescing for the dashboard request.
  //
  // `dashboardRequestSeqRef` is a monotonic id. Only the NEWEST request may apply
  // its result, so a slow OLDER response can never overwrite a newer reading —
  // which is the one way a "refresh" could otherwise show the operator figures
  // they already know to be out of date.
  //
  // `dashboardRefreshQueuedRef` makes the in-flight guard non-lossy: a refresh
  // that arrives while one is running (an explicit Retry, a tab entry, an action
  // that just changed server state) is remembered and run once the running
  // request settles, instead of being silently dropped.
  const dashboardRequestSeqRef = useRef(0);
  const dashboardRefreshQueuedRef = useRef(false);
  // A ref, not state, because a trailing refresh runs from a closure that may
  // predate the data arriving.
  const dashboardHasDataRef = useRef(false);
  // BATCH 3 — stale-data state. A failed refresh must NOT blank, zero or discard
  // figures the server did report earlier: the operator keeps the last known
  // reading, explicitly labelled as such, plus the error and a retry.
  const [dashboardStale, setDashboardStale] = useState(false);
  const [dashboardLoadedAt, setDashboardLoadedAt] = useState('');
  const [dataError, setDataError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');
  const [actionWarning, setActionWarning] = useState('');

  // Emergency pause controls: reports/claims/payments/payouts/handovers,
  // alongside the pre-existing social-publishing pause above. Fetched
  // separately from dashboardData since it's its own small, fast,
  // admin-only endpoint (GET /api/admin/settings/pause-status) rather than
  // folded into the heavier dashboard payload.
  const [pauseStatuses, setPauseStatuses] = useState<Record<string, boolean> | null>(null);

  // Refund reconciliation (A1 unknown-outcome workflow): claims locked in
  // 'refunding' whose provider outcome is UNKNOWN. Safe (never auto-retried)
  // but must be manually reconciled by an admin against the provider.
  const [refundReconcileItems, setRefundReconcileItems] = useState<any[] | null>(null);
  const [refundReconcileLoading, setRefundReconcileLoading] = useState(false);
  const [refundReconcileError, setRefundReconcileError] = useState<string | null>(null);
  const [refundReconcileProcessing, setRefundReconcileProcessing] = useState<string | null>(null);

  // BATCH 2 — whether the unresolved-payout reconciliation panel is disclosed.
  // ONE flag, default CLOSED. The panel is the ONLY reader of GET
  // /api/admin/payout-reconciliation, so keeping it collapsed means an ordinary
  // visit to this tab still costs exactly the dashboard request it always did.
  const [payoutReconciliationOpen, setPayoutReconciliationOpen] = useState(false);

  // On-demand dispute evidence, keyed by dispute id.
  //
  // Evidence (free-text statements and photos submitted by either claimant) is
  // deliberately NOT part of the bulk dashboard payload — it is fetched from
  // the admin-only GET /api/admin/disputes/:id/evidence endpoint only for the
  // disputes an administrator actually opens. Nothing here is ever fabricated:
  // an empty array means "no evidence was submitted", a null value with a
  // non-null error means "we do not know", and the UI states exactly that.
  const [disputeEvidence, setDisputeEvidence] = useState<Record<string, { loading: boolean; error: string | null; items: any[] | null }>>({});

  // Admin 2FA enrollment (Security section, stats tab)
  const [twoFaSetupData, setTwoFaSetupData] = useState<{ secret: string; otpauthUrl: string } | null>(null);
  const [twoFaConfirmCode, setTwoFaConfirmCode] = useState('');
  // Password re-entry required to BEGIN 2FA enrollment (server verified). Kept
  // separate from the disable password so the two flows never share a value.
  const [twoFaStartPassword, setTwoFaStartPassword] = useState('');
  const [twoFaDisablePassword, setTwoFaDisablePassword] = useState('');
  const [twoFaShowDisableForm, setTwoFaShowDisableForm] = useState(false);
  const [twoFaProcessing, setTwoFaProcessing] = useState(false);
  const [twoFaMessage, setTwoFaMessage] = useState('');
  const [twoFaError, setTwoFaError] = useState('');
  const [adminTotpEnabled, setAdminTotpEnabled] = useState(false);
  // BATCH 2 — whether the password re-entry step is revealed. ONE flag serves
  // both first-time enablement and replacement enrollment; the copy differs, the
  // behaviour does not, and the server is what actually re-verifies the password.
  const [twoFaShowEnrollForm, setTwoFaShowEnrollForm] = useState(false);
  // BATCH 2 — the one-time recovery codes returned by /confirm. They live ONLY
  // in this component's memory, and only until the administrator acknowledges
  // them. `null` means "no enrollment is awaiting acknowledgement".
  const [twoFaRecoveryCodes, setTwoFaRecoveryCodes] = useState<string[] | null>(null);
  // BATCH 2 — which clipboard action last succeeded ('secret' | 'codes' | '').
  // Only one confirmation shows at a time, and a clipboard FAILURE is tracked in
  // its own state so it can never be mistaken for a success.
  const [twoFaCopied, setTwoFaCopied] = useState('');
  const [twoFaCopyError, setTwoFaCopyError] = useState('');
  const [paymentStrikes, setPaymentStrikes] = useState<any[]>([]);
  const [paymentStrikesLoading, setPaymentStrikesLoading] = useState(false);

  // New States for Agents Directory & Found Items Tabs
  const [agentSearch, setAgentSearch] = useState('');
  const [agentStatusFilter, setAgentStatusFilter] = useState('all');
  const [expandedAgentId, setExpandedAgentId] = useState<string | null>(null);
  // STEP 8 (GROUP H - item 7) — the drawn board's own state: which hub its
  // panel is showing, and which page of the loaded hubs the footer strip is on.
  // Neither issues a request: the panel reads the row this page already holds.
  //
  // Three values, because the drawing opens with a hub already on screen:
  //   undefined — nobody has chosen yet, so the board shows the first hub the
  //               filters return, which is the row the artboard draws its panel
  //               for (AGT-0121). A dashboard that opens on an empty panel asks
  //               the administrator to make a choice it has already made.
  //   a hub id  — the hub they picked.
  //   null      — they closed the panel, and it stays closed until they pick a
  //               row. Without this third value `Close` would be a button that
  //               appears to do nothing, because the default would re-select.
  const [selectedAgentId, setSelectedAgentId] = useState<string | null | undefined>(undefined);
  const [agentPage, setAgentPage] = useState(1);
  // A filter change starts at the first page: page 3 of the previous result set
  // is meaningless for the new one, and the drawn pager is the only way back.
  useEffect(() => {
    setAgentPage(1);
  }, [agentSearch, agentStatusFilter]);


  // Agent verification photographs (shop front + national ID document) are
  // sensitive vetting evidence and are deliberately NOT part of the bulk
  // /api/admin/dashboard payload. They are fetched on demand for one agent at
  // a time, when that agent's row is expanded.
  const [agentDocs, setAgentDocs] = useState<{ id: string; business_name: string; shop_photo_url: string | null; id_document_photo_url: string | null; has_shop_photo: boolean; has_id_document: boolean } | null>(null);
  const [agentDocsLoading, setAgentDocsLoading] = useState<string | null>(null);
  const [agentDocsError, setAgentDocsError] = useState<string | null>(null);

  const [itemSearch, setItemSearch] = useState('');
  const [itemStatusFilter, setItemStatusFilter] = useState('all');
  const [itemCategoryFilter, setItemCategoryFilter] = useState('all');
  const [itemFlagFilter, setItemFlagFilter] = useState('all');
  const [itemArchiveFilter, setItemArchiveFilter] = useState<'active' | 'archived' | 'withdrawn' | 'all'>('active');
  // STEP 9 (GROUP H - item 8) — the drawn Found Items board's own state: the
  // drawn chip row, which page of the loaded items the footer strip is on, which
  // item's panel is open and which item's FULL RECORD is open below the board.
  // None of them issues a request: every one of them only chooses what to show of
  // the rows this dashboard read already returned.
  //
  // The selection is tri-valued for the same reason the Agent Hub board's is
  // (STEP 8): `undefined` means nobody has chosen yet, so the board opens with the
  // first item the filters return - the drawing's own opening state, a filled
  // panel. A hub id means that is their pick. `null` means they closed the panel,
  // and it stays closed instead of re-selecting itself.
  const [itemQuickFilter, setItemQuickFilter] = useState<FoundItemQuickFilter>('all');
  const [itemPage, setItemPage] = useState(1);
  const [selectedItemId, setSelectedItemId] = useState<string | null | undefined>(undefined);
  const [expandedItemId, setExpandedItemId] = useState<string | null>(null);
  // A filter change starts at the first page: page 3 of the previous result set is
  // meaningless for the new one, and the drawn pager is the only way back.
  useEffect(() => {
    setItemPage(1);
  }, [itemSearch, itemStatusFilter, itemFlagFilter, itemArchiveFilter, itemCategoryFilter, itemQuickFilter]);

  // ---------------------------------------------------------------------------
  // STEP 12 (GROUP H - item 11) — THE DRAWN MANUAL REVIEW BOARD'S OWN STATE.
  //
  // The drawing's card carries a search field, three chips and a Period select,
  // its footer strip carries Previous / Next, and its aside carries the selected
  // row. None of these issues a request: each one only chooses what to show of the
  // rows this dashboard read already returned.
  //
  // The selection is tri-valued for the same reason the Found Items board's is
  // (`selectedItemId` above): `undefined` means nobody has chosen yet, so the board
  // opens with the first row of the page on screen — the drawing's own filled
  // opening state. A reference means that is the operator's pick. `null` means they
  // closed the panel, and it stays closed instead of re-selecting itself.
  // ---------------------------------------------------------------------------
  const [reviewSearch, setReviewSearch] = useState('');
  const [reviewQuick, setReviewQuick] = useState<ManualReviewQuickFilter>('all');
  const [reviewPeriod, setReviewPeriod] = useState<ManualReviewPeriod>('all');
  const [reviewPage, setReviewPage] = useState(1);
  const [reviewRowId, setReviewRowId] = useState<string | null | undefined>(undefined);
  // A filter change starts at the first page: page 3 of the previous result set is
  // meaningless for the new one, and the drawn pager is the only way back.
  useEffect(() => {
    setReviewPage(1);
  }, [reviewSearch, reviewQuick, reviewPeriod]);


  const [lightboxImage, setLightboxImage] = useState<string | null>(null);
  const lightboxCloseRef = useRef<HTMLDivElement | null>(null);

  // The lightbox previously only closed via a mouse click on the backdrop —
  // no Escape key, and nothing to receive that keypress anyway since focus
  // never moved into the dialog when it opened. Moving focus onto the
  // backdrop here means Escape (wired via onKeyDown on that div below)
  // actually reaches a listener, and a keyboard-only admin isn't stuck
  // once they've opened a full-size photo.
  //
  // UX-15H finished that work, in the shared primitive's own order: the opener
  // is remembered so closing the viewer puts focus back on the thumbnail (or
  // evidence photo) it was opened from, and body scroll is locked with
  // scrollbar compensation while it is open (the veil is opaque and full
  // screen, so an unlocked page would only drift invisibly behind the photo
  // and the console would have jumped by the time the viewer closed). This is
  // the `Modal`'s lifecycle, not a second focus system: the Tab trap itself is
  // the shared `trapModalFocus` util, wired to this same container.
  useEffect(() => {
    if (!lightboxImage) return;

    const previouslyFocused = document.activeElement as HTMLElement | null;
    lightboxCloseRef.current?.focus();

    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    const previousOverflow = document.body.style.overflow;
    const previousPaddingRight = document.body.style.paddingRight;
    document.body.style.overflow = 'hidden';
    if (scrollbarWidth > 0) document.body.style.paddingRight = `${scrollbarWidth}px`;

    return () => {
      document.body.style.overflow = previousOverflow;
      document.body.style.paddingRight = previousPaddingRight;
      previouslyFocused?.focus?.();
    };
  }, [lightboxImage]);


  // Categories loading for admin corrections
  const [categories, setCategories] = useState<any[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState<boolean>(true);

  // Admin Categories List & Form states
  const [adminCategories, setAdminCategories] = useState<any[]>([]);
  const [adminCategoriesLoading, setAdminCategoriesLoading] = useState(false);
  const [categoryProposals, setCategoryProposals] = useState<any[]>([]);
  const [categoryProposalsLoading, setCategoryProposalsLoading] = useState(false);
  const [categoryProposalNotes, setCategoryProposalNotes] = useState<Record<string, string>>({});
  const [selectedCategory, setSelectedCategory] = useState<any | null>(null);
  const [showCategoryForm, setShowCategoryForm] = useState<'create' | 'edit' | null>(null);

  const [catFormId, setCatFormId] = useState('');
  const [catFormNameEn, setCatFormNameEn] = useState('');
  const [catFormTotalFee, setCatFormTotalFee] = useState(0);
  const [catFormReplacementValueReference, setCatFormReplacementValueReference] = useState(0);
  const [catFormFinderShare, setCatFormFinderShare] = useState(0);
  const [catFormAgentShare, setCatFormAgentShare] = useState(0);
  const [catFormPlatformShare, setCatFormPlatformShare] = useState(0);
  const [catFormIsSensitive, setCatFormIsSensitive] = useState(true);
  const [catSaving, setCatSaving] = useState(false);
  // Derived fee components are read-only. Admin configures the single customer
  // fee above; the server derives the coordination, complexity and processing parts.
  const [catFormBaseFee, setCatFormBaseFee] = useState(0);
  const [catFormComplexityFee, setCatFormComplexityFee] = useState(0);
  const [catFormDelayFee, setCatFormDelayFee] = useState(0);
  const [catFormCeilingPercent, setCatFormCeilingPercent] = useState(10);
  const [catFormFinderPct, setCatFormFinderPct] = useState(33);
  const [catFormAgentPct, setCatFormAgentPct] = useState(25);
  const [catFormPlatformPct, setCatFormPlatformPct] = useState(42);
  const [catFormFinderRewardCap, setCatFormFinderRewardCap] = useState<string>('');
  const [catFormElevatedReview, setCatFormElevatedReview] = useState(false);
  const [catFormIsAdminModified, setCatFormIsAdminModified] = useState(false);
  // P14A (P14-05) — public-recognition masking style (canonical enum value).
  // 'generic' is the DB column's own default.
  const [catFormPublicClueStyle, setCatFormPublicClueStyle] = useState<string>('generic');

  const resetCategoryForm = (mode: 'create' | 'edit', cat?: any) => {
    setShowCategoryForm(mode);
    if (mode === 'create') {
      setCatFormId('');
      setCatFormNameEn('');
      setCatFormTotalFee(0);
      setCatFormReplacementValueReference(0);
      setCatFormFinderShare(0);
      setCatFormAgentShare(0);
      setCatFormPlatformShare(0);
      setCatFormIsSensitive(true);
      setCatFormBaseFee(0);
      setCatFormComplexityFee(0);
      setCatFormDelayFee(0);
      setCatFormCeilingPercent(10);
      setCatFormFinderPct(CATEGORY_PAYOUT_PERCENTAGES.finder);
      setCatFormAgentPct(CATEGORY_PAYOUT_PERCENTAGES.agent);
      setCatFormPlatformPct(CATEGORY_PAYOUT_PERCENTAGES.platform);
      setCatFormFinderRewardCap('');
      setCatFormElevatedReview(false);
      setCatFormIsAdminModified(false);
      setCatFormPublicClueStyle('generic');
      setSelectedCategory(null);
    } else if (mode === 'edit' && cat) {
      setCatFormId(cat.id);
      setCatFormNameEn(cat.name_en);
      setCatFormTotalFee(Number(cat.total_fee) || 0);
      setCatFormReplacementValueReference(Number(cat.replacement_value_reference) || 0);
      const loadedSplit = calculateCategoryPayoutSplit(Number(cat.total_fee) || 0);
      setCatFormFinderShare(loadedSplit.finderShare);
      setCatFormAgentShare(loadedSplit.agentShare);
      setCatFormPlatformShare(loadedSplit.platformShare);
      setCatFormIsSensitive(cat.is_sensitive_document || false);
      setCatFormBaseFee(cat.base_fee !== undefined && cat.base_fee !== null ? Number(cat.base_fee) : 0);
      setCatFormComplexityFee(cat.complexity_fee !== undefined && cat.complexity_fee !== null ? Number(cat.complexity_fee) : 0);
      setCatFormDelayFee(cat.delay_fee !== undefined && cat.delay_fee !== null ? Number(cat.delay_fee) : 0);
      setCatFormCeilingPercent(Number(cat.ceiling_percent ?? 10));
      setCatFormFinderPct(CATEGORY_PAYOUT_PERCENTAGES.finder);
      setCatFormAgentPct(CATEGORY_PAYOUT_PERCENTAGES.agent);
      setCatFormPlatformPct(CATEGORY_PAYOUT_PERCENTAGES.platform);
      setCatFormFinderRewardCap(cat.finder_reward_cap !== undefined && cat.finder_reward_cap !== null ? String(cat.finder_reward_cap) : '');
      setCatFormElevatedReview(cat.elevated_review || false);
      setCatFormIsAdminModified(false);
      setCatFormPublicClueStyle(cat.public_clue_style || 'generic');
      setSelectedCategory(cat);
    }
  };

  // Manual Review Form states
  const [selectedReviewItem, setSelectedReviewItem] = useState<any | null>(null);
  const [reviewCategoryId, setReviewCategoryId] = useState('national-id');
  const [reviewOcrNumber, setReviewOcrNumber] = useState('');
  const [reviewOcrName, setReviewOcrName] = useState('');
  const [reviewIsDescriptionOnly, setReviewIsDescriptionOnly] = useState(false);
  const [reviewDescription, setReviewDescription] = useState('');
  const [reviewAssignedAgentId, setReviewAssignedAgentId] = useState('');
  // STAGE 3B-3 — the reason the server now REQUIRES for every manual assignment,
  // reassignment or removal, and the inline error slot that shows its verdict.
  // The value is validated with the SAME pure policy the server uses
  // (config/adminAssignmentReasonPolicy) so the operator sees the refusal before
  // a round trip, while the server remains the authority.
  const [reviewAssignmentReason, setReviewAssignmentReason] = useState('');
  const [reviewReasonError, setReviewReasonError] = useState('');
  // STAGE 3B-6D — the administrator's explicit acknowledgement of an
  // out-of-county assignment. Deliberately NOT derived from the reason text or
  // from any other field: the server demands this one flag, and only this one.
  const [reviewGeographyAck, setReviewGeographyAck] = useState(false);
  const [reviewSaving, setReviewSaving] = useState(false);
  const [adminActionProcessing, setAdminActionProcessing] = useState(false);
  // ---------------------------------------------------------------------------
  // STAGE 3B-6D — THE CANDIDATE LIST, DERIVED FROM THE SERVER'S OWN FACTS.
  //
  // The dropdown used to be `dashboardData.agents.filter(status === 'active')`,
  // which is not the eligibility rule and showed none of the geography behind the
  // choice. This projection (services/adminAssignmentCandidates) copies the
  // server's isAgentActionable() verdict, places the item's county first, then the
  // sub-county, then a real distance when both coordinate pairs are usable, and
  // breaks ties on ascending id exactly as the matcher does.
  //
  // It is a PURE function of the item and the dashboard payload: no request, no
  // assignment, no second opinion about eligibility, and no invented distance —
  // an unusable coordinate yields the words "Distance not available", never 0 km.
  // The panel still submits to the ONE existing review route, which re-checks
  // eligibility, geography and the assignment reason before writing anything.
  // ---------------------------------------------------------------------------
  const reviewAssignmentCandidates = useMemo(
    () => buildAssignmentCandidates({ item: selectedReviewItem, agents: dashboardData?.agents }),
    [selectedReviewItem, dashboardData?.agents],
  );



  // Confirmation Modal State
  const [confirmModal, setConfirmModal] = useState<{
    title: string;
    message: string;
    onConfirm: () => void;
  } | null>(null);

  // ---------------------------------------------------------------------------
  // UX-15G — THE CONFIRMATION DIALOG IS THE SHARED ui/Modal.
  //
  // WHY THIS EXISTS
  //   The overlay every confirmation flow shared was hand-built JSX: no dialog
  //   semantics, no focus management, no Escape handling, and a scrim that could
  //   not be dismissed at all. It is now the SAME shared ui/Modal the refund
  //   reconciliation (P1-01), the item-review reason step (UX-15E) and the
  //   agent-warning reason step (UX-15F) use, so the dialog structure, the focus
  //   trap, focus restoration, Escape and the scrim all come from one primitive.
  //
  // WHAT DID NOT CHANGE
  //   Everything the flows DO. `confirmModal` still stores exactly the title, the
  //   message and the callback each flow already built; no endpoint, method,
  //   payload, authorization, success/error handling, refresh or processing flag
  //   was touched; the confirm control still runs the callback and then dismisses
  //   in that same order; and dismissal still only clears the pending request, so
  //   a cancelled confirmation can never run the callback.
  // ---------------------------------------------------------------------------
  /** The ONE dismissal path. Cancel, the header close control, Escape and the
   *  scrim all route here, and it can only clear the pending request — it never
   *  reaches the stored callback, so no dismissal can confirm anything. */
  const closeConfirmModal = () => setConfirmModal(null);

  /** The ONE confirmation path. It runs the stored callback and then dismisses —
   *  the same two statements in the same order the hand-built overlay used, so
   *  every flow keeps its own loading, refresh and banner handling. */
  const confirmPendingAction = () => {
    if (!confirmModal) return;
    confirmModal.onConfirm();
    setConfirmModal(null);
  };

  // ---------------------------------------------------------------------------
  // PROD BATCH 3 / P1-01 — refund reconciliation confirmation.
  //
  // WHY THIS EXISTS
  //   Both refund-reconciliation outcomes were previously guarded by
  //   `window.confirm(...)`. A browser-native dialog is unstyled, cannot be
  //   translated, blocks the main thread, is not focus-managed, and — most
  //   seriously for a financial action — cannot show a loading state, so an
  //   operator could not tell a finished reconciliation from a stalled one.
  //
  //   It is now the SHARED ui/Modal, which already provides focus trapping,
  //   Escape-to-cancel, focus restoration, `role="dialog"` + `aria-modal`, a
  //   scrollable body and a footer action row. No second modal component was
  //   introduced.
  //
  // WHAT DID NOT CHANGE
  //   The endpoint, the Authorization bearer, the request bodies, the
  //   `refundReconcileProcessing` guard that disables the originating row, the
  //   authoritative refreshes after success, and every server-side rule. Only
  //   HOW the operator confirms changed. No refund business logic was touched.
  // ---------------------------------------------------------------------------
  const [refundConfirm, setRefundConfirm] = useState<null | {
    kind: 'finalize' | 'revert';
    claimId: string;
  }>(null);

  const startReview = (item: any) => {
    setSelectedReviewItem(item);
    setReviewCategoryId(item.verified_category_id || item.category_id || item.finder_selected_category_id || item.suggested_category_id || 'national-id');
    setReviewOcrNumber('');
    setReviewOcrName('');
    setReviewIsDescriptionOnly(item.isDescriptionOnly || false);
    setReviewDescription(item.description || '');
    setReviewAssignedAgentId(item.assigned_agent_id || '');
    // A reason typed for a previous item must never travel to this one.
    setReviewAssignmentReason('');
    setReviewReasonError('');
    // STAGE 3B-6D — nor must a previous item's out-of-county acknowledgement.
    setReviewGeographyAck(false);
  };

  /**
   * STAGE 3B-3 — THE REASON IS COLLECTED AND ENFORCED HERE.
   *
   * The form now distinguishes three saves, which the old code could not:
   *   * a plain correction (no agent change) — no reason, no assignment field, so
   *     it no longer trips the server's "a reason is required to assign an Agent";
   *   * an assignment or reassignment (the selected hub differs from the current
   *     one) — the reason is REQUIRED and validated, the currently selected agent
   *     is preserved when validation fails, and the server's own refusal is
   *     displayed in the same inline slot;
   *   * a removal — its own explicit button (never a side effect of clearing the
   *     dropdown), which posts the same reason to the removal endpoint.
   */
  const handleSaveReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReviewItem) return;
    // DUPLICATE-SUBMIT PROTECTION: the flag is checked before anything else and
    // the submit control is disabled while it is set, so a double click or a
    // double Enter cannot produce two assignments (and therefore two history
    // events and two sets of notifications).
    if (reviewSaving) return;

    const currentAgentId = selectedReviewItem.assigned_agent_id || '';
    const agentChanged = reviewAssignedAgentId !== currentAgentId;

    let assignmentReason = '';
    if (agentChanged && reviewAssignedAgentId) {
      const validated = validateAdminAssignmentReason(reviewAssignmentReason);
      if (!validated.ok) {
        // The selection and the typed reason are deliberately left untouched so
        // the operator can correct the reason without re-picking the hub.
        setReviewReasonError(validated.error);
        return;
      }
      assignmentReason = validated.reason;
    }

    setReviewSaving(true);
    setActionSuccess('');
    setActionWarning('');
    setDataError('');
    setReviewReasonError('');

    try {
      const response = await fetch(`/api/admin/items/${selectedReviewItem.id}/review`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          categoryId: reviewCategoryId,
          ocrExtractedNumber: reviewIsDescriptionOnly ? null : reviewOcrNumber,
          ocrExtractedName: reviewIsDescriptionOnly ? null : reviewOcrName,
          isDescriptionOnly: reviewIsDescriptionOnly,
          description: reviewDescription,
          // Sent ONLY when the holder actually changes. Sending the unchanged
          // holder would demand a reason for a description fix and would record
          // an assignment decision nobody made.
          assignedAgentId: agentChanged && reviewAssignedAgentId ? reviewAssignedAgentId : undefined,
          reason: agentChanged && reviewAssignedAgentId ? assignmentReason : undefined,
          // STAGE 3B-6D — sent ONLY when the operator actually ticked the
          // out-of-county confirmation. The server compares the item's county with
          // the chosen hub's and refuses (409) without it; a same-county or
          // unknown-county assignment ignores the flag entirely.
          geographyAcknowledged:
            agentChanged && reviewAssignedAgentId && reviewGeographyAck ? true : undefined,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Review save failed');
      }

      setActionSuccess(
        agentChanged && reviewAssignedAgentId
          ? 'Item saved and the assigned agent was updated.'
          : 'Item manual review saved successfully and is now searchable.'
      );
      setSelectedReviewItem(null);
      fetchDashboardData();
    } catch (e: any) {
      // The server's own reason/custody verdict is shown where the operator is
      // looking, not only in the page-level banner.
      setReviewReasonError(e.message);
    } finally {
      setReviewSaving(false);
    }
  };

  /**
   * STAGE 3B-3 — REMOVE THE ASSIGNED AGENT.
   *
   * A separate action on purpose: it is a different decision from "save the
   * form", it removes responsibility rather than moving it, and it must never be
   * triggered by clearing a dropdown. It shares the same reason field, uses the
   * same validation policy, and the same duplicate-submit guard.
   */
  const handleRemoveAssignedAgent = async (itemId: string) => {
    if (reviewSaving) return;
    const validated = validateAdminAssignmentReason(reviewAssignmentReason);
    if (!validated.ok) {
      setReviewReasonError(validated.error);
      return;
    }

    setReviewSaving(true);
    setActionSuccess('');
    setActionWarning('');
    setDataError('');
    setReviewReasonError('');

    try {
      const response = await fetch(`/api/admin/items/${itemId}/unassign`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ reason: validated.reason }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Removing the assigned agent failed');
      }

      setActionSuccess('The assigned agent was removed and the item is back in the assignment queue.');
      setSelectedReviewItem(null);
      fetchDashboardData();
    } catch (e: any) {
      setReviewReasonError(e.message);
    } finally {
      setReviewSaving(false);
    }
  };

  const fetchDashboardData = async () => {
    if (!token) return;
    // BATCH 3 — a refresh that arrives while one is running is COALESCED, not
    // dropped: the request in flight is already fetching the newest server state,
    // and the operator's Retry / tab entry is honoured by the trailing refresh
    // this function runs from its finally block below.
    if (dashboardFetchInFlightRef.current) dashboardRefreshQueuedRef.current = true;
    // Avoid a duplicate concurrent request (e.g. login fetch + a tab-entry
    // refetch overlapping). The one already in flight is authoritative enough.
    if (dashboardFetchInFlightRef.current) return;
    dashboardFetchInFlightRef.current = true;
    // Monotonic id for THIS request. Only the newest request may apply state.
    const requestSeq = (dashboardRequestSeqRef.current += 1);
    setDataError('');
    setDashboardLoading(true);
    try {
      const response = await fetch('/api/admin/dashboard', {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.status === 401 || response.status === 403) {
        setToken(null);
        setAuthError('Your administrator session has expired or is invalid. Please log in again.'
        );
        return;
      }

      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        throw new Error('The system returned an invalid response. Please try again shortly.'
        );
      }

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to fetch admin statistics.');
      }
      // BATCH 3 — VALIDATE BEFORE ANYTHING IS RENDERED. A 200 whose body is not
      // the statistics this console was built against (no `stats` block, a missing
      // required field, or a string/NaN/fractional count) is a FAILED refresh, not
      // a set of zeros: it is reported below, and the figures already on screen
      // are kept and marked stale rather than replaced by an invented figure.
      const readout = readOverviewStats(data);
      if (!readout.ok) {
        throw new Error(readout.reason || 'The dashboard returned an incomplete response. Reload to try again.');
      }
      // A newer request has already been issued; its result is the current one,
      // so this one must not apply (or clear) anything.
      if (requestSeq !== dashboardRequestSeqRef.current) return;
      setDashboardData(data);
      dashboardHasDataRef.current = true;
      setAdminTotpEnabled(!!data.currentAdminTotpEnabled);
      // A successful reading clears the stale marker and stamps the reading time.
      setDashboardStale(false);
      setDashboardLoadedAt(new Date().toISOString());
    } catch (e: any) {
      // A superseded request must never report its failure over a newer reading.
      if (requestSeq !== dashboardRequestSeqRef.current) return;
      setDataError(e.message);
      // With figures already on screen this failure makes them STALE. It does not
      // license showing zeros, and it does not clear what the server did report.
      setDashboardStale(dashboardHasDataRef.current);
    } finally {
      dashboardFetchInFlightRef.current = false;
      setDashboardLoading(false);
      // BATCH 3 — trailing refresh. The flag is cleared BEFORE the call, so this
      // can only ever add one request per coalesced arrival (never a loop).
      if (dashboardRefreshQueuedRef.current) {
        dashboardRefreshQueuedRef.current = false;
        void fetchDashboardData();
      }
    }
  };

  const fetchPauseStatuses = async () => {
    if (!token) return;
    try {
      const response = await fetch('/api/admin/settings/pause-status', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (response.ok && data.statuses) {
        setPauseStatuses(data.statuses);
      }
    } catch {
      // Non-critical — the dedicated pause toggle buttons below re-fetch
      // this after every successful toggle, and the social-publishing
      // toggle (which already has its own state in dashboardData) is
      // unaffected by this call failing.
    }
  };

  const handleTogglePause = async (scope: string, paused: boolean) => {
    setActionSuccess('');
    setActionWarning('');
    setDataError('');
    applyConsoleAction({ type: 'begin', key: pauseScopeActionKey(scope) });
    try {
      const response = await fetch('/api/admin/settings/pause', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ scope, paused }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || `Failed to update ${scope} pause setting`);
      }
      setActionSuccess(data.message || 'Setting updated.');
      fetchPauseStatuses();
    } catch (e: any) {
      setDataError(e.message);
    } finally {
      applyConsoleAction({ type: 'finish', key: pauseScopeActionKey(scope) });
    }
  };

  const fetchCategoryProposals = async () => {
    if (!token) return;
    setCategoryProposalsLoading(true);
    try {
      const response = await fetch('/api/admin/category-proposals?status=all', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not load category proposals.');
      setCategoryProposals(Array.isArray(data) ? data : []);
    } catch (error: any) {
      setActionWarning(error?.message || 'Category proposals could not be loaded.');
    } finally {
      setCategoryProposalsLoading(false);
    }
  };

  const openApprovedCategoryProposal = (proposal: any) => {
    const id = String(proposal.proposed_name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50);
    resetCategoryForm('create');
    setCatFormId(id);
    setCatFormNameEn(proposal.proposed_name);
    setShowCategoryForm('create');
  };

  const handleCategoryProposalDecision = async (proposal: any, decision: 'approved' | 'rejected') => {
    setActionSuccess('');
    setActionWarning('');
    const reviewNote = (categoryProposalNotes[proposal.id] || '').trim();
    if (decision === 'rejected' && !reviewNote) {
      setActionWarning('Add a short reason before rejecting this proposal.');
      return;
    }
    try {
      const response = await fetch(`/api/admin/category-proposals/${encodeURIComponent(proposal.id)}/decision`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ decision, reviewNote }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not review category proposal.');
      setActionSuccess(data.message || 'Category proposal reviewed.');
      setCategoryProposalNotes(current => ({ ...current, [proposal.id]: '' }));
      await fetchCategoryProposals();
      if (decision === 'approved') {
        // Approval does not invent pricing. Open the existing category form with
        // the reviewed name prefilled; the approved proposal remains available
        // here until an administrator actually creates the live category.
        openApprovedCategoryProposal(proposal);
      }
    } catch (error: any) {
      setActionWarning(error?.message || 'Category proposal review failed.');
    }
  };

  const fetchAdminCategories = async () => {
    if (!token) return;
    fetchCategoryProposals();
    setAdminCategoriesLoading(true);
    try {
      const response = await fetch('/api/admin/categories', {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.status === 401 || response.status === 403) {
        setToken(null);
        setAuthError('Your administrator session has expired or is invalid. Please log in again.'
        );
        return;
      }

      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        throw new Error('The system returned an invalid response. Please try again shortly.'
        );
      }

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to fetch admin categories.');
      }
      setAdminCategories(data);
    } catch (e: any) {
      setDataError(e.message);
    } finally {
      setAdminCategoriesLoading(false);
    }
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionSuccess('');
    setActionWarning('');
    setDataError('');

    // ID validation for create mode
    if (showCategoryForm === 'create') {
      if (!catFormId || !/^[a-z0-9-]+$/.test(catFormId)) {
        setDataError('ID must be lowercase-kebab-case (e.g., national-id) and cannot be empty.');
        return;
      }
    }

    if (!catFormNameEn.trim()) {
      setDataError('An English category name is required.');
      return;
    }

    const total = Number(Number(catFormTotalFee).toFixed(2));
    if (!Number.isFinite(total) || total <= 0) {
      setDataError('Enter a positive customer recovery fee before saving this category.');
      return;
    }
    const payoutSplit = calculateCategoryPayoutSplit(total);
    const feeComponents = deriveCategoryFeeComponents(total, catFormIsSensitive);

    setCatSaving(true);
    try {
      const url = showCategoryForm === 'create'
        ? '/api/admin/categories'
        : `/api/admin/categories/${catFormId}`;
      const method = showCategoryForm === 'create' ? 'POST' : 'PUT';

      const bodyData = {
        id: catFormId,
        name_en: catFormNameEn,
        total_fee: total,
        replacement_value_reference: Number(catFormReplacementValueReference) || 0,
        finder_share: payoutSplit.finderShare,
        agent_share: payoutSplit.agentShare,
        platform_share: payoutSplit.platformShare,
        is_sensitive_document: catFormIsSensitive,
        base_fee: feeComponents.base_fee,
        complexity_fee: feeComponents.complexity_fee,
        delay_fee: feeComponents.delay_fee,
        ceiling_percent: Number(catFormCeilingPercent),
        finder_pct: CATEGORY_PAYOUT_PERCENTAGES.finder,
        agent_pct: CATEGORY_PAYOUT_PERCENTAGES.agent,
        platform_pct: CATEGORY_PAYOUT_PERCENTAGES.platform,
        finder_reward_cap: null,
        elevated_review: catFormElevatedReview,
        is_admin_modified: false,
        public_clue_style: catFormPublicClueStyle,
      };

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(bodyData),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to save category');
      }

      setActionSuccess(showCategoryForm === 'create'
        ? 'Category created successfully!'
        : 'Category updated successfully!'
      );
      setShowCategoryForm(null);
      fetchAdminCategories();
      // Also sync user categories lists
      const catRes = await fetch('/api/categories');
      const catData = await catRes.json();
      setCategories(catData);
      // PHASE 16.1 BATCH 1A — create OR update succeeded, so the App-level
      // (public/reference) list is now stale: refresh it. Fired only here, after
      // the server confirmed the mutation, so a failed save never triggers it.
      onCategoriesChanged?.();
    } catch (e: any) {
      setDataError(e.message);
    } finally {
      setCatSaving(false);
    }
  };

  const handleDeleteCategory = (id: string, nameEn: string) => {
    setActionSuccess('');
    setActionWarning('');
    setDataError('');

    setConfirmModal({
      title: 'Delete Category',
      message: `Are you sure you want to delete the category "${nameEn}"? This action cannot be undone.`,
      onConfirm: async () => {
        try {
          const res = await fetch(`/api/admin/categories/${id}`, {
            method: 'DELETE',
            headers: {
              Authorization: `Bearer ${token}`,
            },
          });

          const data = await res.json();
          if (!res.ok) {
            throw new Error(data.error || 'Failed to delete category.');
          }

          setActionSuccess('Category deleted successfully!');
          fetchAdminCategories();
          // Also sync user categories lists
          const catRes = await fetch('/api/categories');
          const catData = await catRes.json();
          setCategories(catData);
          // PHASE 16.1 BATCH 1A — the delete succeeded; the App-level list must
          // drop the removed category. Only reached after res.ok.
          onCategoriesChanged?.();
        } catch (e: any) {
          setDataError(e.message);
        }
      }
    });
  };

  /**
   * CAT-04 (Phase 16.1 Batch 2) — activate / deactivate a category.
   *
   * A one-click LIFECYCLE action against
   * PUT /api/admin/categories/:id/active. The SERVER is the authority — this
   * never hides anything client-side — and the endpoint writes exactly one
   * column, so deactivating a category can never disturb its names, fees or any
   * other setting an admin has configured.
   *
   * The public category list is refreshed afterwards because it is active-only:
   * a deactivated category disappears from every "choose a category" surface
   * (Finder, Owner, lost reports, Agent verification) while every historical
   * record that references it stays exactly as it is.
   */
  const handleToggleCategoryActive = async (id: string, nameEn: string, nextActive: boolean) => {
    setActionSuccess('');
    setActionWarning('');
    setDataError('');
    setCatSaving(true);
    try {
      const res = await fetch(`/api/admin/categories/${id}/active`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ is_active: nextActive }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to update the category lifecycle state.');
      }

      setActionSuccess(nextActive
        ? (`"${nameEn}" is now active.`)
        : (`"${nameEn}" is now inactive — it can no longer be chosen for new reports. Existing records are unaffected.`));

      fetchAdminCategories();
      // Keep the (active-only) public list in step.
      const catRes = await fetch('/api/categories');
      const catData = await catRes.json();
      setCategories(catData);
      // PHASE 16.1 BATCH 1A — deactivation/reactivation changed which categories
      // are actually selectable, so the App-level list must be refreshed too;
      // otherwise a deactivated category would keep appearing in the homepage
      // explorer and the Finder/Owner selects until a reload. Only reached after
      // res.ok.
      onCategoriesChanged?.();
    } catch (e: any) {
      setDataError(e.message);
    } finally {
      setCatSaving(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchDashboardData();
      fetchAdminCategories();
      fetchPauseStatuses();
    }
  }, [token]);

  useEffect(() => {
    if (activeTab === 'categories' && token) {
      fetchAdminCategories();
    }
  }, [activeTab]);

  // Keep the Agents directory authoritative. /api/admin/dashboard is fetched on
  // login and after admin mutations, so if a new agent registers (or is
  // approved/suspended) while this admin is ALREADY authenticated, the list can
  // otherwise go stale the moment the admin returns to the Agents tab. Re-pull
  // on tab entry instead of showing a stale/no-longer-accurate agent list.
  // Deps intentionally [activeTab] only (matching the categories effect above):
  // fetch-on-login already covers token changes, and including token here would
  // double-fetch when a login happens while already on the Agents tab.
  useEffect(() => {
    if (activeTab === 'agents' && token) {
      fetchDashboardData();
    }
  }, [activeTab]);

  // Load refund-reconciliation claims when the admin opens the Disputes tab
  // (where these are surfaced) and whenever the admin session changes.
  useEffect(() => {
    if (activeTab === 'disputes' && token) {
      fetchRefundReconciliation();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, token]);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        setCategoriesLoading(true);
        const res = await fetch('/api/categories');
        const data = await res.json();
        setCategories(data);
      } catch (e) {
        console.error("Failed to fetch categories in AdminView:", e);
      } finally {
        setCategoriesLoading(false);
      }
    };
    fetchCategories();
  }, []);

  const fetchPaymentStrikes = async () => {
    if (!token) return;
    setPaymentStrikesLoading(true);
    setDataError('');
    try {
      const response = await fetch('/api/admin/payment-strikes', {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.status === 401 || response.status === 403) {
        setToken(null);
        setAuthError('Your administrator session has expired or is invalid. Please log in again.'
        );
        return;
      }

      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        throw new Error('The system returned an invalid response. Please try again shortly.'
        );
      }

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to fetch payment strikes.');
      }
      setPaymentStrikes(data.strikes || []);
    } catch (e: any) {
      setDataError(e.message);
    } finally {
      setPaymentStrikesLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'strikes' && token) {
      fetchPaymentStrikes();
    }
  }, [activeTab, token]);

  const handleClearStrikes = (phone: string) => {
    setActionSuccess('');
    setActionWarning('');
    setDataError('');

    setConfirmModal({
      title: 'Clear Payment Strikes',
      message: `Are you sure you want to clear all payment strikes for ${phone}?`,
      onConfirm: async () => {
        setAdminActionProcessing(true);
        try {
          const response = await fetch(`/api/admin/payment-strikes/${phone}/clear`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
          });
          const data = await response.json();
          if (!response.ok) {
            throw new Error(data.error || 'Failed to clear strikes');
          }
          setActionSuccess(data.message || `Cleared payment strikes for ${phone}`);
          fetchPaymentStrikes(); // Reload list
        } catch (e: any) {
          setDataError(e.message);
        } finally {
          setAdminActionProcessing(false);
        }
      }
    });
  };

  // Admin authenticate
  const [pendingTwoFactorToken, setPendingTwoFactorToken] = useState<string | null>(null);
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [twoFactorLoading, setTwoFactorLoading] = useState(false);

  const handleAdminAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);

    try {
      const response = await fetch('/api/auth/admin-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, passcode }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Incorrect password');
      }

      // Password verified, but this account has 2FA enrolled — the server
      // deliberately withheld the real session token and issued a
      // short-lived pending one instead. Show the code-entry step rather
      // than logging in.
      if (data.requiresTwoFactor) {
        setPendingTwoFactorToken(data.pendingToken);
        return;
      }

      setToken(data.token);
      setAdminTotpEnabled(!!data.profile?.totpEnabled);
    } catch (e: any) {
      setAuthError(e.message);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleTwoFactorVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setTwoFactorLoading(true);

    try {
      const response = await fetch('/api/auth/admin-login/verify-2fa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pendingToken: pendingTwoFactorToken, code: twoFactorCode }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Incorrect 2FA code');
      }

      setToken(data.token);
      setAdminTotpEnabled(!!data.profile?.totpEnabled);
      setPendingTwoFactorToken(null);
      setTwoFactorCode('');
    } catch (e: any) {
      setAuthError(e.message);
    } finally {
      setTwoFactorLoading(false);
    }
  };

  // ===========================================================================
  // BATCH 2 — ADMIN 2FA ENROLLMENT UX (QR code + one-time recovery codes)
  // ===========================================================================
  // A status-first translation of a failed 2FA request into copy the
  // administrator can act on. The server's HTTP status is the stable contract;
  // its `error` string (already bilingual, and free of any secret) is used only
  // for the plain 4xx cases. A raw status code, internal identifier or stack
  // trace is never shown.
  const twoFaFailureMessage = (response: Response, fallback: string) => {
    if (response.status === 429) {
      return 'Too many attempts. Please wait a few minutes and try again.';
    }
    if (response.status === 401) {
      return 'That password is not correct.';
    }
    if (response.status === 403) {
      return 'Your administrator session is no longer valid. Please sign in again.';
    }
    if (response.status >= 500) {
      return 'The server could not complete that request. Please try again shortly.';
    }
    return fallback;
  };

  // A stale enrollment is one whose staged secret /confirm can no longer match:
  // the server answers 409 when a concurrent setup or disable replaced it, or
  // 400 with "start again" when no valid pending secret is left. Either way the
  // local provisioning state is discarded, so the console can never keep showing
  // a QR code that corresponds to nothing.
  const isStaleTwoFaEnrollment = (status: number, message: string) =>
    status === 409 || /start (2fa setup first|again)/i.test(message);

  // Every byte of provisioning material is dropped here. Nothing was ever
  // written to storage, a query string, a log or the DOM outside the panel.
  const discardTwoFaProvisioning = () => {
    setTwoFaSetupData(null);
    setTwoFaConfirmCode('');
    setTwoFaStartPassword('');
  };

  // Reveal the password re-entry step. Nothing is requested and no secret exists
  // yet: the server issues one only after the password is re-verified inside
  // handleTwoFaStartSetup below.
  const openTwoFaEnrollForm = () => {
    setTwoFaError('');
    setTwoFaMessage('');
    setTwoFaShowDisableForm(false);
    setTwoFaShowEnrollForm(true);
  };

  // Abandon enrollment: provisioning state, the re-entry password and every
  // clipboard message are cleared.
  const cancelTwoFaEnrollForm = () => {
    setTwoFaShowEnrollForm(false);
    setTwoFaError('');
    setTwoFaCopyError('');
    setTwoFaCopied('');
    discardTwoFaProvisioning();
  };

  // Begin 2FA enrollment: fetch a fresh secret/QR from the server. Nothing
  // is enabled yet — that only happens once handleTwoFaConfirm below
  // succeeds with a real code from the admin's authenticator app.
  const handleTwoFaStartSetup = async () => {
    setTwoFaError('');
    setTwoFaMessage('');
    setTwoFaCopyError('');
    setTwoFaCopied('');
    setTwoFaProcessing(true);
    try {
      const response = await fetch('/api/auth/admin-2fa/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        // Password re-entry: the server requires the current password to begin
        // (re-)enrollment, so a stolen session token alone cannot replace 2FA.
        body: JSON.stringify({ password: twoFaStartPassword }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        const serverMessage = typeof data?.error === 'string' ? data.error : '';
        throw new Error(
          twoFaFailureMessage(
            response,
            serverMessage || ('Could not start 2FA setup.')
          )
        );
      }
      // Component state ONLY: never localStorage / sessionStorage / IndexedDB,
      // never a query string, never a log.
      setTwoFaSetupData({ secret: data.secret, otpauthUrl: data.otpauthUrl });
      setTwoFaRecoveryCodes(null);
      setTwoFaStartPassword('');
      setTwoFaShowEnrollForm(false);
    } catch (e: any) {
      // An incorrect password keeps the form open so it can simply be retyped.
      setTwoFaError(e.message);
    } finally {
      setTwoFaProcessing(false);
    }
  };

  const handleTwoFaConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setTwoFaError('');
    setTwoFaMessage('');
    setTwoFaCopyError('');
    setTwoFaCopied('');
    setTwoFaProcessing(true);
    try {
      const response = await fetch('/api/auth/admin-2fa/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ code: twoFaConfirmCode }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        const serverMessage = typeof data?.error === 'string' ? data.error : '';
        // A stale / replaced enrollment cannot be recovered by retrying: drop the
        // provisioning state and send the administrator back to step one. The
        // code is never retried automatically.
        if (isStaleTwoFaEnrollment(response.status, serverMessage)) {
          discardTwoFaProvisioning();
          setTwoFaError(
            'This setup is no longer valid. Please start 2FA setup again.'
          );
        } else {
          setTwoFaError(
            twoFaFailureMessage(response, serverMessage || ('Incorrect code.'))
          );
        }
        return;
      }
      setAdminTotpEnabled(true);
      setTwoFaMessage(typeof data?.message === 'string' ? data.message : '');
      setTwoFaSetupData(null);
      setTwoFaConfirmCode('');
      setTwoFaStartPassword('');
      setTwoFaShowEnrollForm(false);
      // The one-time recovery codes are shown ONCE, here, and nowhere else. They
      // stay in component memory only until the administrator acknowledges them.
      const codes = Array.isArray(data?.recoveryCodes) ? data.recoveryCodes : [];
      setTwoFaRecoveryCodes(codes.length > 0 ? codes : null);
    } catch (e: any) {
      setTwoFaError(e.message);
    } finally {
      setTwoFaProcessing(false);
    }
  };

  // The recovery codes have been acknowledged. Clearing them (with all other
  // provisioning state) is the ONLY route back to the normal enabled state, so a
  // code can never linger in memory after the screen is left.
  const finishTwoFaEnrollment = () => {
    setTwoFaRecoveryCodes(null);
    setTwoFaCopied('');
    setTwoFaCopyError('');
    discardTwoFaProvisioning();
  };

  // Digits only: the field filters keystrokes rather than mapping arbitrary
  // characters onto a code, and it can never exceed six digits.
  const handleTwoFaCodeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setTwoFaConfirmCode(e.target.value.replace(/[^0-9]/g, '').slice(0, 6));
  };

  // Copy a value to the clipboard. A missing or blocked Clipboard API is
  // reported to the administrator with a manual instruction instead of failing
  // silently; the copied text itself is NEVER logged or persisted.
  const copyTwoFaValue = async (value: string, what: 'secret' | 'codes') => {
    setTwoFaCopyError('');
    setTwoFaCopied('');
    try {
      const clipboard = navigator.clipboard;
      if (!clipboard || typeof clipboard.writeText !== 'function') {
        throw new Error('clipboard-unavailable');
      }
      await clipboard.writeText(value);
      setTwoFaCopied(what);
    } catch {
      setTwoFaCopyError(
        'Copying is not available in this browser. Please select the text and copy it manually.'
      );
    }
  };

  const copyTwoFaSecret = () => {
    if (!twoFaSetupData?.secret) return;
    void copyTwoFaValue(twoFaSetupData.secret, 'secret');
  };

  const copyTwoFaRecoveryCodes = () => {
    if (!twoFaRecoveryCodes || twoFaRecoveryCodes.length === 0) return;
    // ONLY the codes themselves — never explanatory copy that could carry a
    // value the administrator did not intend to share.
    void copyTwoFaValue(twoFaRecoveryCodes.join('\n'), 'codes');
  };

  const handleTwoFaDisable = async (e: React.FormEvent) => {
    e.preventDefault();
    setTwoFaError('');
    setTwoFaMessage('');
    setTwoFaProcessing(true);
    try {
      const response = await fetch('/api/auth/admin-2fa/disable', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ password: twoFaDisablePassword }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        const serverMessage = typeof data?.error === 'string' ? data.error : '';
        throw new Error(
          twoFaFailureMessage(response, serverMessage || ('Incorrect password.'))
        );
      }
      setTwoFaMessage(typeof data?.message === 'string' ? data.message : '');
      setTwoFaShowDisableForm(false);
      setTwoFaDisablePassword('');
      setAdminTotpEnabled(false);
      // Disabling tears the enrollment down, so any recovery codes still on
      // screen for this account are no longer valid and are dropped too.
      setTwoFaRecoveryCodes(null);
      discardTwoFaProvisioning();
    } catch (e: any) {
      setTwoFaError(e.message);
    } finally {
      setTwoFaProcessing(false);
    }
  };

  // Fetch the expanded agent's vetting photographs on demand. The bulk
  // dashboard intentionally no longer carries these URLs (see
  // services/adminSafeViews.ts), so the console asks for them only when an
  // administrator actually opens one agent's row.
  //
  // RACE GUARD (6G/N5): expanding agent A then quickly agent B must never let
  // A's slow response land after B's and overwrite B's panel with A's
  // documents. Two mechanisms, mirroring the ClaimsAdministration pattern:
  //   1. AbortController — the in-flight request for the previous row is
  //      aborted the moment a new expansion starts.
  //   2. A sequence counter — a late response that slipped past the abort
  //      (e.g. resolved in the same tick) is discarded unless it is still the
  //      latest issued request.
  const agentDocsAbortRef = useRef<AbortController | null>(null);
  const agentDocsSeqRef = useRef(0);
  const fetchAgentDocuments = async (agentId: string) => {
    agentDocsAbortRef.current?.abort();
    const controller = new AbortController();
    agentDocsAbortRef.current = controller;
    const seq = ++agentDocsSeqRef.current;
    setAgentDocsError(null);
    setAgentDocsLoading(agentId);
    try {
      const response = await fetch(`/api/admin/agents/${encodeURIComponent(agentId)}/documents`, {
        headers: { Authorization: `Bearer ${token}` },
        signal: controller.signal,
      });
      const data = await response.json().catch(() => ({}));
      if (seq !== agentDocsSeqRef.current) return; // stale response — a newer row was opened
      if (!response.ok) throw new Error(data.error || 'Could not load verification photographs.');
      setAgentDocs(data.documents || null);
    } catch (e: any) {
      if (e?.name === 'AbortError' || seq !== agentDocsSeqRef.current) return; // superseded, not an error
      setAgentDocs(null);
      setAgentDocsError(e.message);
    } finally {
      if (seq === agentDocsSeqRef.current) setAgentDocsLoading(null);
    }
  };

  useEffect(() => {
    if (!expandedAgentId || !token) return;
    fetchAgentDocuments(expandedAgentId);
    // Deps intentionally [expandedAgentId, token]: the fetch should fire once
    // per row expansion / session change, not on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expandedAgentId, token]);

  // Abort any in-flight document fetch when the row is collapsed or the
  // console unmounts, so a late response can never write into a closed panel.
  useEffect(() => {
    // Always return cleanup, including while a row is expanded. The previous
    // version returned early for an expanded row, so navigating away from the
    // Admin console could leave its private-document request running.
    return () => {
      agentDocsAbortRef.current?.abort();
      agentDocsAbortRef.current = null;
      agentDocsSeqRef.current++;
    };
  }, [expandedAgentId]);

  // Approve Agent
  const [locationFormAgentId, setLocationFormAgentId] = useState<string | null>(null);
  const [locationFormLat, setLocationFormLat] = useState('');
  const [locationFormLon, setLocationFormLon] = useState('');

  const handleSetAgentLocation = async (id: string) => {
    setActionSuccess('');
    setActionWarning('');
    setDataError('');
    if (!locationFormLat || !locationFormLon) {
      setDataError('Enter both latitude and longitude.');
      return;
    }
    setAdminActionProcessing(true);
    try {
      const response = await fetch(`/api/admin/agents/${id}/location`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ latitude: locationFormLat, longitude: locationFormLon }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to update agent location');
      }
      setActionSuccess(data.message);
      setLocationFormAgentId(null);
      setLocationFormLat('');
      setLocationFormLon('');
      fetchDashboardData(); // Reload
    } catch (e: any) {
      setDataError(e.message);
    } finally {
      setAdminActionProcessing(false);
    }
  };

  // ---------------------------------------------------------------------------
  // STAGE 3B-6A — SERVICE GEOGRAPHY (COUNTY + SUB-COUNTY) CORRECTION.
  //
  // Two independent axes, two independent actions, on purpose:
  //   * "Set Coordinates Manually" (above) fixes WHERE THE HUB IS;
  //   * this fixes WHICH AREA THE HUB SERVES.
  // Before this, the second axis could only be written once, at registration, so
  // a hub with a wrong or missing county was permanently unmatchable and the
  // console had no way to notice or repair it.
  //
  // The form collects the same three things the server requires — canonical
  // county, a sub-county belonging to it, and an administrator's reason — and
  // validates the reason through the SAME policy the server enforces, so the
  // inline verdict and the server's 400 cannot disagree.
  // ---------------------------------------------------------------------------
  const [geoFormAgentId, setGeoFormAgentId] = useState<string | null>(null);
  const [geoFormCounty, setGeoFormCounty] = useState('');
  const [geoFormUnitId, setGeoFormUnitId] = useState('');
  const [geoFormReason, setGeoFormReason] = useState('');
  const [geoFormError, setGeoFormError] = useState('');

  const openAgentGeographyForm = (agent: any) => {
    setGeoFormAgentId(agent.id);
    setGeoFormCounty(agent.county || '');
    setGeoFormUnitId(agent.administrative_unit_id || '');
    setGeoFormReason('');
    setGeoFormError('');
  };

  const closeAgentGeographyForm = () => {
    setGeoFormAgentId(null);
    setGeoFormCounty('');
    setGeoFormUnitId('');
    setGeoFormReason('');
    setGeoFormError('');
  };

  const handleCorrectAgentGeography = async (id: string) => {
    setActionSuccess('');
    setActionWarning('');
    setDataError('');
    setGeoFormError('');

    if (!geoFormCounty) {
      setGeoFormError('Choose the county this Agent hub serves.');
      return;
    }
    if (!geoFormUnitId) {
      setGeoFormError('Choose the sub-county this Agent hub serves.');
      return;
    }
    const validatedReason = validateAdminAssignmentReason(geoFormReason);
    if (!validatedReason.ok) {
      // The selection and the typed reason stay exactly as they are, so the
      // operator can fix the reason without re-picking the geography.
      setGeoFormError(validatedReason.error);
      return;
    }

    setAdminActionProcessing(true);
    try {
      const response = await fetch(`/api/admin/agents/${id}/geography`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          county: geoFormCounty,
          administrativeUnitId: geoFormUnitId,
          reason: validatedReason.reason,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to correct agent geography');
      }
      // STAGE 3B-6A §4 — WHAT THE CORRECTION ACTUALLY CHANGED.
      //   The server re-runs the existing pending-item matcher after the correction
      //   commits and reports it as `auto_assignment`. Reporting it here is the
      //   difference between "saved" and "saved, and three waiting items are now
      //   routed to this hub"; a correction that matched nothing is still a valid
      //   correction, so the message is never turned into a failure.
      const matchedCount = Array.isArray(data.auto_assignment?.assigned)
        ? data.auto_assignment.assigned.length
        : 0;
      setActionSuccess(
        matchedCount > 0
          ? `${data.message} ${matchedCount} waiting item${matchedCount === 1 ? '' : 's'} from the manual queue ${matchedCount === 1 ? 'is' : 'are'} now matched to this hub.`
          : data.message,
      );
      closeAgentGeographyForm();
      fetchDashboardData(); // Reload
    } catch (e: any) {
      setGeoFormError(e.message);
    } finally {
      setAdminActionProcessing(false);
    }
  };

  // ---------------------------------------------------------------------------
  // STAGE 3B-6B — ITEMS STRANDED AT A HUB THAT CANNOT ACT.
  //
  // Suspending a hub (or leaving it email-unverified) makes it ineligible for
  // work, but the items already pointing at it stay assigned, awaiting a drop-off
  // that will never be accepted. This panel asks the server what those items are
  // and offers the ONE explicit, audited action that returns the releasable ones
  // to the queue. Items the hub has already physically received are LISTED but
  // never offered: they need a custody decision this console does not make.
  // ---------------------------------------------------------------------------
  const [strandedAgentId, setStrandedAgentId] = useState<string | null>(null);
  const [strandedData, setStrandedData] = useState<any | null>(null);
  const [strandedLoading, setStrandedLoading] = useState(false);
  const [strandedReason, setStrandedReason] = useState('');
  const [strandedError, setStrandedError] = useState('');

  const fetchStrandedItems = async (agentId: string) => {
    setStrandedAgentId(agentId);
    setStrandedData(null);
    setStrandedError('');
    setStrandedReason('');
    setStrandedLoading(true);
    try {
      const response = await fetch(`/api/admin/agents/${agentId}/stranded-items`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to load the items held by this Agent');
      }
      setStrandedData(data);
    } catch (e: any) {
      setStrandedError(e.message);
    } finally {
      setStrandedLoading(false);
    }
  };

  const closeStrandedPanel = () => {
    setStrandedAgentId(null);
    setStrandedData(null);
    setStrandedError('');
    setStrandedReason('');
  };

  const handleReleaseStrandedItems = async (agentId: string) => {
    if (strandedLoading) return;
    setActionSuccess('');
    setActionWarning('');
    setDataError('');
    setStrandedError('');

    const validatedReason = validateAdminAssignmentReason(strandedReason);
    if (!validatedReason.ok) {
      setStrandedError(validatedReason.error);
      return;
    }

    setStrandedLoading(true);
    try {
      const response = await fetch(`/api/admin/agents/${agentId}/release-stranded-items`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ reason: validatedReason.reason }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Releasing the stranded items failed');
      }
      setActionSuccess(data.message);
      setStrandedReason('');
      // Re-read rather than assuming: the server reports what it actually
      // released, and anything it refused is still shown.
      await fetchStrandedItems(agentId);
      fetchDashboardData();
    } catch (e: any) {
      setStrandedError(e.message);
    } finally {
      setStrandedLoading(false);
    }
  };

  const handleApproveAgent = (id: string) => {
    setActionSuccess('');
    setActionWarning('');
    setDataError('');

    setConfirmModal({
      title: 'Approve Agent',
      message: "Are you sure you want to approve this agent? They will gain access to handle sensitive documents and receive payouts.",
      onConfirm: async () => {
        setAdminActionProcessing(true);
        try {
          const response = await fetch(`/api/admin/agents/${id}/approve`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}` },
          });
          const data = await response.json();
          if (!response.ok) {
            throw new Error(data.error || 'Failed to approve agent');
          }
          setActionSuccess(data.message);
          fetchDashboardData(); // Reload
        } catch (e: any) {
          setDataError(e.message);
        } finally {
          setAdminActionProcessing(false);
        }
      }
    });
  };

  // Suspend Agent
  const handleSuspendAgent = (id: string) => {
    setActionSuccess('');
    setActionWarning('');
    setDataError('');

    setConfirmModal({
      title: 'Suspend Agent',
      message: "Are you sure you want to suspend this agent? They will no longer be able to accept drop-offs or process handovers.",
      onConfirm: async () => {
        setAdminActionProcessing(true);
        try {
          const response = await fetch(`/api/admin/agents/${id}/suspend`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}` },
          });
          const data = await response.json();
          if (!response.ok) {
            throw new Error(data.error || 'Failed to suspend agent');
          }
          // STAGE 3B-6B — a suspension that strands work must SAY so. The server
          // reports what the hub was holding; without this the operator had no
          // reason to look, and the finder waited for a drop-off that could never
          // happen.
          setActionSuccess(
            data.stranded_headline
              ? `${data.message} ${data.stranded_headline}`
              : data.message
          );
          fetchDashboardData(); // Reload
        } catch (e: any) {
          setDataError(e.message);
        } finally {
          setAdminActionProcessing(false);
        }
      }
    });
  };

  // Issue Official Warning to Agent
  // UX-15F — THE REASON STEP IS THE SHARED ui/Modal, NOT window.prompt().
  //
  // WHY THIS EXISTS
  //   The "Issue Warning" action collected its audit-logged reason with a native
  //   `prompt()`. A browser prompt is unstyled, cannot be translated, cannot
  //   render a validation message, is not focus-managed and blocks the main
  //   thread — so it read as a different product bolted onto this console. It is
  //   now the SAME shared ui/Modal the refund reconciliation adopted in P1-01 and
  //   the item-review reason step adopted in UX-15E. No second dialog component
  //   was introduced, and the bespoke confirm modal keeps its own later scope.
  //
  // WHAT DID NOT CHANGE
  //   The warning TARGET, the endpoint, the Authorization bearer, the
  //   `{ reason }` body, the EXACT blank-reason guard the prompt used
  //   (`!reason || reason.trim() === ''` — a missing, empty or whitespace-only
  //   reason issues no warning at all), the UNTRIMMED reason that is sent, the
  //   success / error banners, the `adminActionProcessing` guard and the
  //   dashboard refresh. Only HOW the reason is collected changed.
  /** The UNCHANGED warning mutation: same endpoint, same authorization, same
   *  `{ reason }` payload, same success / error handling, same refresh. */
  const handleWarnAgent = (id: string, reason: string) => {
    setActionSuccess('');
    setActionWarning('');
    setDataError('');
    setAdminActionProcessing(true);

    fetch(`/api/admin/agents/${id}/warn`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ reason }),
    })
      .then(async res => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to warn agent');
        setActionSuccess(data.message);
        fetchDashboardData();
      })
      .catch(err => setDataError(err.message))
      .finally(() => setAdminActionProcessing(false));
  };

  // --- UX-15F dialog state: the target agent, the typed reason and its
  // validation message — nothing else, and no change to the agent shape. ---
  const [agentWarnPrompt, setAgentWarnPrompt] = useState<{ agentId: string } | null>(null);
  const [agentWarnReason, setAgentWarnReason] = useState('');
  const [agentWarnReasonError, setAgentWarnReasonError] = useState('');

  /** Cancel / dismiss: closes the dialog with no request, no mutation and no
   *  console state change — exactly what cancelling the old prompt did. */
  const closeAgentWarnDialog = () => {
    setAgentWarnPrompt(null);
    setAgentWarnReason('');
    setAgentWarnReasonError('');
  };

  /** Opens the shared dialog for ONE agent. Records the target only: no request
   *  and no mutation yet, exactly like the prompt it replaces, which also did
   *  nothing until the administrator submitted. */
  const openAgentWarnDialog = (id: string) => {
    setAgentWarnReason('');
    setAgentWarnReasonError('');
    setAgentWarnPrompt({ agentId: id });
  };

  /**
   * Submits the collected reason. The blank-reason rule is the SAME guard the
   * prompt enforced: a missing or whitespace-only reason issued no warning at
   * all, so it is now rejected IN PLACE — where the administrator is looking,
   * instead of failing silently — the mutation is never reached, and the dialog
   * stays open so the reason can be filled in. On a valid reason the dialog
   * closes exactly as the prompt did, and the reason reaches the mutation
   * UNTRIMMED, exactly as before.
   */
  const confirmAgentWarn = () => {
    if (!agentWarnPrompt) return;
    const { agentId } = agentWarnPrompt;
    const reason = agentWarnReason;
    if (!reason || reason.trim() === '') {
      setAgentWarnReasonError('A reason is required.');
      return;
    }
    closeAgentWarnDialog();
    handleWarnAgent(agentId, reason);
  };

  // Refund reconciliation (A1): fetch claims awaiting manual refund reconciliation.
  const fetchRefundReconciliation = async () => {
    if (!token) return;
    setRefundReconcileLoading(true);
    try {
      const response = await fetch('/api/admin/refund-reconciliation', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to fetch refund reconciliation.');
      }
      if (!Array.isArray(data.items)) throw new Error('The refund reconciliation response was invalid.');
      setRefundReconcileItems(data.items);
      setRefundReconcileError(null);
    } catch (e: any) {
      setRefundReconcileError(e instanceof Error ? e.message : 'Refund reconciliation could not be read.');
    } finally {
      setRefundReconcileLoading(false);
    }
  };

  // Admin has verified with the provider that the refund WAS executed.
  // P1-01: the browser-native confirm() is replaced by the shared ui/Modal. The
  // request below is UNCHANGED — same endpoint, same auth, same refreshes.
  /** Opens the confirmation dialog (P1-01). No request is made until confirmed. */
  const handleRefundFinalize = (claimId: string) => setRefundConfirm({ kind: 'finalize', claimId });

  /** Opens the confirmation dialog (P1-01). No request is made until confirmed. */
  const handleRefundRevert = (claimId: string) => setRefundConfirm({ kind: 'revert', claimId });

  const executeRefundOutcome = async (kind: 'finalize' | 'revert', claimId: string) => {
    setRefundReconcileProcessing(claimId);
    try {
      const url = `/api/admin/refund-reconciliation/${encodeURIComponent(claimId)}/${kind}`;
      const res = await fetch(url, {
        method: 'POST',
        headers:
          kind === 'revert'
            ? { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }
            : { Authorization: `Bearer ${token}` },
        ...(kind === 'revert'
          ? { body: JSON.stringify({ reason: 'Admin confirmed with the provider that the refund was NOT executed.' }) }
          : {}),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || (kind === 'finalize' ? 'Finalize failed.' : 'Revert failed.'));
      if (kind === 'finalize') setActionSuccess(data.message);
      else setActionWarning(data.message);
      fetchRefundReconciliation();
      fetchDashboardData();
    } finally {
      setRefundReconcileProcessing(null);
    }
  };

  /**
   * P1-01: one confirmation surface for both reconciliation outcomes.
   *
   * The dialog STAYS OPEN while the request is in flight and the confirm button
   * is disabled + `aria-busy`, so a slow call cannot be fired twice and the
   * operator can see that work is happening. It closes ONLY when the server has
   * answered successfully; on failure it stays open and the authoritative
   * `dataError` (rendered inside the dialog) is shown, so the operator can read
   * what went wrong and retry without re-deciding from scratch.
   *
   * This does not change the request itself — only when the dialog dismisses.
   */
  const [refundConfirmBusy, setRefundConfirmBusy] = useState(false);

  const confirmRefundOutcome = async () => {
    if (!refundConfirm || refundConfirmBusy) return;
    const { kind, claimId } = refundConfirm;
    setRefundConfirmBusy(true);
    setDataError('');
    setActionWarning('');
    setActionSuccess('');
    try {
      // Throws on a non-2xx so a failure never reports success.
      await executeRefundOutcome(kind, claimId);
      setRefundConfirm(null);
    } catch (err: any) {
      setDataError(err?.message || 'Action failed.');
    } finally {
      setRefundConfirmBusy(false);
    }
  };

  // Load the on-demand evidence for one dispute. Cached per dispute id; the
  // administrator triggers it explicitly, so opening the tab does not fan out
  // one request per dispute.
  const fetchDisputeEvidence = async (disputeId: string) => {
    setDisputeEvidence((prev) => ({
      ...prev,
      [disputeId]: { loading: true, error: null, items: prev[disputeId]?.items ?? null },
    }));
    try {
      const response = await fetch(`/api/admin/disputes/${encodeURIComponent(disputeId)}/evidence`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Could not load dispute evidence.');
      setDisputeEvidence((prev) => ({
        ...prev,
        [disputeId]: { loading: false, error: null, items: Array.isArray(data.evidence) ? data.evidence : [] },
      }));
    } catch (e: any) {
      setDisputeEvidence((prev) => ({
        ...prev,
        [disputeId]: { loading: false, error: e.message || 'Could not load dispute evidence.', items: null },
      }));
    }
  };

  // Resolve Dispute.
  //
  // The winning claim id comes from the claimant summary the API actually
  // returned for THIS dispute, and is validated before anything is sent. The
  // previous version read two field names that never existed on the API
  // response, so it submitted `undefined` and every attempt failed.
  const handleResolveDispute = (dispute: any, claimant: any) => {
    setActionSuccess('');
    setActionWarning('');
    setDataError('');

    const winningClaimId = typeof claimant?.claim_id === 'string' ? claimant.claim_id.trim() : '';
    const participatingClaimIds = Array.isArray(dispute?.claimants)
      ? dispute.claimants.map((c: any) => (typeof c?.claim_id === 'string' ? c.claim_id : '')).filter(Boolean)
      : [];

    // Never submit an incomplete decision. If the API has not supplied a real
    // participating claim id, say so rather than firing a request that cannot
    // succeed.
    if (!winningClaimId) {
      setDataError(
        'This dispute has no usable claim ID for that claimant, so it cannot be resolved from the console. Reload the dashboard; if it persists, the dispute record is incomplete.'
      );
      return;
    }
    if (!participatingClaimIds.includes(winningClaimId)) {
      setDataError(
        'That claim is not one of the two claimants in this dispute. Nothing was submitted.'
      );
      return;
    }

    const roleLabel = claimant.role === 'original'
      ? ('Claimant A — original claim')
      : ('Claimant B — contesting claim');

    // D-B1 FIX — the consequence must describe the LOSER's actual outcome.
    // The previous version keyed the sentence off `claimant.has_paid_escrow`,
    // i.e. the WINNER (the person being awarded), while the wording described
    // the OPPOSING side — so it could tell an admin that a refund would be
    // queued when the loser had never paid, or that the loser would merely be
    // rejected when they had in fact paid. The refund decision is made from
    // the LOSER's payment state, so the confirmation must read the opposing
    // claimant's flag.
    const opponents = (Array.isArray(dispute?.claimants) ? dispute.claimants : [])
      .filter((c: any) => c && c.claim_id && c.claim_id !== winningClaimId);
    const opponent = opponents[0] || null;
    const winnerPaid = !!claimant.has_paid_escrow;
    const loserPaid = !!opponent?.has_paid_escrow;

    const winnerOutcome = winnerPaid
      ? ('Winning claim stays paid — the money is held while the item is handed over, then released.')
      : ('Winning claim is NOT paid — it goes back to PENDING VERIFICATION and must complete verification and payment normally.');
    const loserOutcome = loserPaid
      ? ('Losing claim HAS paid — it will be locked to REFUNDING and a real M-Pesa refund will be attempted.')
      : ('Losing claim has NOT paid — no refund is owed and it will simply be REJECTED.');
    const opponentLabel = opponent
      ? `${opponent.role === 'original' ? ('Claimant A') : ('Claimant B')} (${opponent.owner_phone || ('no phone recorded')}, ${'claim'} ${opponent.claim_id})`
      : ('the opposing claimant');

    setConfirmModal({
      title: 'Resolve Dispute',
      message:
        `${'Award'} ${dispute.id} (${'item'} ${dispute.item_id}) ` +
        `${'to'} ${roleLabel} — ${'phone'} ${claimant.owner_phone || ('no phone recorded')}, ` +
        `${'claim'} ${winningClaimId}.\n\n` +
        `${'Outcome for the winning claim'}: ${winnerOutcome}\n` +
        `${'Outcome for'} ${opponentLabel}: ${loserOutcome}\n\n` +
        ('This decision is final and cannot be undone.'),
      onConfirm: async () => {
        setAdminActionProcessing(true);
        try {
          const response = await fetch('/api/admin/disputes/resolve', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              disputeId: dispute.id,
              winningClaimId,
              // Record only what actually happened. The previous note asserted
              // that the administrator had reviewed "official government-issued
              // ID proofs" — which the console does not display — writing a
              // fabricated justification into the audit trail.
              adminNotes: `Resolved from the admin console in favour of the ${claimant.role} claimant (claim ${winningClaimId}).`,
            }),
          });

          const data = await response.json();
          if (!response.ok) {
            throw new Error(data.error || 'Dispute resolution failed');
          }

          // A refund that did not go through cleanly is reported with
          // success:true (the dispute itself WAS resolved — that decision
          // doesn't get rolled back) plus a `refundFailed` (a definite provider
          // rejection: nothing was sent) or `refundUnknown` (BATCH 1B-C1-R1:
          // IntaSend did not confirm THIS refund transaction, so the money may
          // or may not have moved and the claim stays locked in 'refunding')
          // flag, so it lands here rather than the catch block below. Both must
          // stand out from a routine success message: a green "resolved" toast
          // for a refund that is not confirmed would tell the administrator a
          // refund is done when it is not.
          if (data.refundFailed || data.refundUnknown) {
            setActionWarning(data.message);
          } else {
            setActionSuccess(data.message);
          }
          fetchDashboardData(); // Reload
        } catch (e: any) {
          setDataError(e.message);
        } finally {
          setAdminActionProcessing(false);
        }
      }
    });
  };

  const handleRejectAsSpam = async (itemId: string) => {
    setActionSuccess('');
    setActionWarning('');
    setDataError('');
    setReviewSaving(true);
    try {
      const response = await fetch(`/api/admin/items/${itemId}/reject`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ reason: 'Admin manual-review queue rejection (Spam)' }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to reject as spam');
      }

      setActionSuccess('Item manual review: Item rejected as spam and removed from queue.');
      setSelectedReviewItem(null);
      fetchDashboardData();
    } catch (e: any) {
      setDataError(e.message);
    } finally {
      setReviewSaving(false);
    }
  };

  // --- Stolen-property state machine & settlement release actions ---
  // The platform never adjudicates the underlying accusation — these calls
  // only ever change an item's claimability, and every reason given here is
  // recorded server-side in the audit log against the acting admin.
  //
  // D-2B-B BATCH 2 — WHY THIS IS ONE OBJECT AND NOT A `string | null`:
  //   The marker used to be a single scalar, so starting an action on claim B
  //   overwrote claim A's marker (A's control re-enabled while A's request was
  //   still running) and finishing B cleared A's marker outright. It is now a set
  //   of action keys, owned by the pure reducer below, plus the settlement whose
  //   payout-confirmation step is open. `reduceConsoleActions` is the ONLY place
  //   that decides anything; this component performs what it decides.
  const [consoleActions, setConsoleActions] = useState<ConsoleActions>(NO_CONSOLE_ACTIONS);
  /**
   * The SAME value, readable synchronously. React state is not readable until the
   * next render, and two clicks inside one tick must see each other's key —
   * otherwise a double submission would be judged twice against the same stale
   * value and both would be sent.
   */
  const consoleActionsRef = useRef<ConsoleActions>(NO_CONSOLE_ACTIONS);

  /** Applies ONE action event and returns the claim whose payout initiation must
   *  now be sent, or null — which is every event except 'confirm-payout'. */
  const applyConsoleAction = (event: ConsoleActionEvent): string | null => {
    const { actions, payoutClaimIdToInitiate } = reduceConsoleActions(consoleActionsRef.current, event);
    if (actions !== consoleActionsRef.current) {
      consoleActionsRef.current = actions;
      setConsoleActions(actions);
    }
    return payoutClaimIdToInitiate;
  };


  const handleItemReviewStatusChange = async (itemId: string, action: 'flag-stolen' | 'legal-hold' | 'clear-hold', reason: string) => {
    setActionSuccess('');
    setActionWarning('');
    setDataError('');
    applyConsoleAction({ type: 'begin', key: itemReviewActionKey(itemId, action) });
    try {
      const response = await fetch(`/api/admin/items/${itemId}/${action}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ reason }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || `Failed to ${action.replace('-', ' ')}`);
      }
      setActionSuccess(data.message || 'Item status updated.');
      fetchDashboardData();
    } catch (e: any) {
      setDataError(e.message);
    } finally {
      applyConsoleAction({ type: 'finish', key: itemReviewActionKey(itemId, action) });
    }
  };

  // ---------------------------------------------------------------------------
  // UX-15E — THE ITEM-REVIEW REASON STEP IS THE SHARED ui/Modal, NOT window.prompt().
  //
  // WHY THIS EXISTS
  //   The three stolen-property / legal-hold transitions each require an
  //   operator-entered reason, and that reason was collected with a native
  //   `window.prompt()`. A browser prompt is unstyled, cannot be translated,
  //   cannot render a validation message, is not focus-managed, and blocks the
  //   main thread — so it read as a different product bolted onto this console.
  //
  //   It is now the SAME shared ui/Modal the refund reconciliation adopted in
  //   P1-01 (focus trap, Escape-to-cancel, focus restoration, role="dialog" +
  //   aria-modal, scrollable body, footer action row). No second dialog
  //   component was introduced, and the bespoke confirm modal below is left
  //   untouched — it keeps its own dedicated scope.
  //
  // WHAT DID NOT CHANGE
  //   The endpoint, the Authorization bearer, the `{ reason }` body, the
  //   required/optional rule per action, the exact 'A reason is required.'
  //   message, the `.trim()` applied to whatever the operator types, the
  //   `itemActionProcessing` guard that disables the originating row, and every
  //   server-side rule. Only HOW the reason is collected changed.
  // ---------------------------------------------------------------------------
  const [itemReviewPrompt, setItemReviewPrompt] = useState<null | {
    itemId: string;
    action: 'flag-stolen' | 'legal-hold' | 'clear-hold' | 'withdraw' | 'archive' | 'restore';
    promptLabel: string;
  }>(null);
  const [itemReviewReason, setItemReviewReason] = useState('');
  const [itemReviewReasonError, setItemReviewReasonError] = useState('');

  /** Cancel / dismiss: closes the dialog with no mutation, no request and no
   *  state transition — exactly what cancelling the old prompt did. */
  const closeItemReviewPrompt = () => {
    setItemReviewPrompt(null);
    setItemReviewReason('');
    setItemReviewReasonError('');
  };

  /** Opens the shared dialog. No request and no mutation yet, exactly like the
   *  prompt it replaces, which also did nothing until the operator submitted. */
  const promptItemReviewStatusChange = (itemId: string, action: 'flag-stolen' | 'legal-hold' | 'clear-hold' | 'withdraw' | 'archive' | 'restore', promptLabel: string) => {
    setItemReviewReason('');
    setItemReviewReasonError('');
    setItemReviewPrompt({ itemId, action, promptLabel });
  };

  /**
   * Submits the collected reason. The required-reason rule is IDENTICAL to the
   * one the prompt enforced — a blank or whitespace-only reason for
   * `flag-stolen`, `legal-hold` and `withdraw` is rejected with the same
   * 'A reason is required.' message and the mutation is never called; only the
   * PLACE that message appears changed (inside the dialog, where the operator is
   * looking, instead of the console-level error banner). `clear-hold` stays
   * optional. The dialog closes on submit exactly as the prompt did, and the
   * mutation receives `reason.trim()`.
   */
  const confirmItemReviewStatusChange = () => {
    if (!itemReviewPrompt) return;
    const { itemId, action } = itemReviewPrompt;
    const reason = itemReviewReason;
    if ((action === 'flag-stolen' || action === 'legal-hold' || action === 'withdraw' || action === 'archive' || action === 'restore') && !reason.trim()) {
      setItemReviewReasonError('A reason is required.');
      return;
    }
    closeItemReviewPrompt();
    if (action === 'withdraw') {
      void handleWithdrawFoundItem(itemId, reason.trim());
      return;
    }
    if (action === 'archive') {
      void handleArchiveFoundItem(itemId, reason.trim());
      return;
    }
    if (action === 'restore') {
      void handleRestoreFoundItem(itemId, reason.trim());
      return;
    }
    handleItemReviewStatusChange(itemId, action, reason.trim());
  };

  const handleWithdrawFoundItem = async (itemId: string, reason: string) => {
    const key = `found-listing-withdraw:${itemId}`;
    applyConsoleAction({ type: 'begin', key });
    setDataError('');
    setActionSuccess('');
    try {
      const response = await fetch(`/api/admin/items/${encodeURIComponent(itemId)}/withdraw`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ reason }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.error || 'The found listing could not be removed.');
      setActionSuccess(data.message || 'Found listing removed from public discovery.');
      await fetchDashboardData();
    } catch (error: any) {
      setDataError(error?.message || 'The found listing could not be removed.');
    } finally {
      applyConsoleAction({ type: 'finish', key });
    }
  };

  const handleArchiveFoundItem = async (itemId: string, reason: string) => {
    const key = `found-item-archive:${itemId}`;
    applyConsoleAction({ type: 'begin', key });
    setDataError(''); setActionSuccess('');
    try {
      const response = await fetch(`/api/admin/items/${encodeURIComponent(itemId)}/archive`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ reason }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.error || 'The found item could not be archived.');
      setActionSuccess(data.message || 'Found item archived from Admin operational views.');
      await fetchDashboardData();
    } catch (error: any) {
      setDataError(error?.message || 'The found item could not be archived.');
    } finally {
      applyConsoleAction({ type: 'finish', key });
    }
  };

  const handleRestoreFoundItem = async (itemId: string, reason: string) => {
    const key = `found-item-restore:${itemId}`;
    applyConsoleAction({ type: 'begin', key });
    setDataError(''); setActionSuccess('');
    try {
      const response = await fetch(`/api/admin/items/${encodeURIComponent(itemId)}/restore`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ reason }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.error || 'The found item could not be restored.');
      setActionSuccess(data.message || 'Found item restored to Admin operational views.');
      await fetchDashboardData();
    } catch (error: any) {
      setDataError(error?.message || 'The found item could not be restored.');
    } finally {
      applyConsoleAction({ type: 'finish', key });
    }
  };

  const handleReleaseSettlementNow = async (claimId: string) => {
    setActionSuccess('');
    setActionWarning('');
    setDataError('');
    applyConsoleAction({ type: 'begin', key: legacySettlementReleaseActionKey(claimId) });
    try {
      const response = await fetch(`/api/admin/claims/${claimId}/release-settlement`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to release settlement');
      }
      setActionSuccess(data.message || 'Settlement released.');
      // A release changes the claim's state; the readiness checklist is stale.
      void refreshSettlementReadiness(claimId);
      fetchDashboardData();
    } catch (e: any) {
      setDataError(e.message);
    } finally {
      applyConsoleAction({ type: 'finish', key: legacySettlementReleaseActionKey(claimId) });
    }
  };

  // ---------------------------------------------------------------------------
  // SETTLEMENT POLICY — automatic approval and payout after the configured review period.
  //
  // The Admin may approve the exact booked finder/agent payout rows as soon as
  // handover is recorded. Approval is a durable human decision with a reason;
  // it does not move money. The background executor waits until settle_at,
  // rechecks the dispute/hold state and every ledger/recipient/provider guard,
  // then starts payout automatically. The manual initiate action remains only
  // as an audited recovery path for a due, already-approved claim.
  // ---------------------------------------------------------------------------
  // PHASE 3 — read-only readiness per pending settlement. A missing entry means
  // "not checked yet"; the server still decides on initiation.
  const [settlementReadinessById, setSettlementReadinessById] = useState<
    Record<string, SettlementReadinessView | null>
  >({});
  const [settlementReadinessLoadingById, setSettlementReadinessLoadingById] = useState<
    Record<string, boolean>
  >({});
  const [settlementReadinessErrorById, setSettlementReadinessErrorById] = useState<
    Record<string, string>
  >({});
  // PHASE 3 FIX — ONE per-claim read path with a per-claim sequence guard. A slow
  // response for a superseded read can never overwrite a newer one, and a failure
  // CLEARS the cached result instead of leaving a stale `ready: true` behind.
  // Updates are keyed by claim id, so one claim's refresh cannot touch another's.
  const settlementReadinessRequestIdRef = useRef<Record<string, number>>({});

  const refreshSettlementReadiness = useCallback(
    async (claimId: string): Promise<void> => {
      if (!token || !claimId) return;
      const requestId = (settlementReadinessRequestIdRef.current[claimId] ?? 0) + 1;
      settlementReadinessRequestIdRef.current[claimId] = requestId;
      // A recheck is in flight: the initiate control is disabled by the gate until
      // the server answers, so an old `ready: true` cannot enable a payout.
      setSettlementReadinessLoadingById((current) => ({ ...current, [claimId]: true }));
      setSettlementReadinessErrorById((current) => ({ ...current, [claimId]: '' }));
      try {
        const readiness = await fetchSettlementReadiness(token, claimId);
        if (settlementReadinessRequestIdRef.current[claimId] !== requestId) return;
        setSettlementReadinessById((current) => ({ ...current, [claimId]: readiness }));
      } catch (error: any) {
        if (settlementReadinessRequestIdRef.current[claimId] !== requestId) return;
        // FAIL CLOSED: never keep a previously-ready result after a failed recheck.
        setSettlementReadinessById((current) => ({ ...current, [claimId]: null }));
        setSettlementReadinessErrorById((current) => ({
          ...current,
          [claimId]: error?.message || 'Readiness could not be checked.',
        }));
      } finally {
        if (settlementReadinessRequestIdRef.current[claimId] === requestId) {
          setSettlementReadinessLoadingById((current) => ({ ...current, [claimId]: false }));
        }
      }
    },
    [token],
  );
  // Persistent for this browser session until dismissed. It names the exact
  // claim and the server's refusal reason, and is never cleared by a refresh.
  const [settlementRefusalBanner, setSettlementRefusalBanner] = useState<{
    claimId: string;
    code: string;
    message: string;
  } | null>(null);

  const [settlementApprovalPrompt, setSettlementApprovalPrompt] = useState<{ claimId: string } | null>(null);
  const [settlementApprovalReason, setSettlementApprovalReason] = useState('');
  const [settlementApprovalReasonError, setSettlementApprovalReasonError] = useState('');

  // D-2B-B BATCH 4 — the combined action's step. `null` means closed, and only the
  // claim id is kept: the approval reason is transient, and the password is a
  // credential that lives in component state ONLY until this request is over (it
  // is cleared on cancel, on success and on failure, so a retry re-types it).
  const [settlementApproveAndPayPrompt, setSettlementApproveAndPayPrompt] = useState<{ claimId: string } | null>(null);
  // ADM-001 — WHICH SETTLEMENT ROW THE CLAIMS SCREEN ASKED FOR.
  //
  // The claim detail drawer can name the settlement for a pending_settlement
  // claim, but the ONLY supported place to act on it is the Pending Settlements
  // list under Money → Ledger. This holds the claim id the operator navigated
  // from (not a second source of truth: it selects an existing row and is
  // cleared the moment another section is opened), so the row can be highlighted
  // and scrolled into view without duplicating any payout control.
  const [settlementFocusClaimId, setSettlementFocusClaimId] = useState<string | null>(null);
  const [settlementApproveAndPayReason, setSettlementApproveAndPayReason] = useState('');
  const [settlementApproveAndPayPassword, setSettlementApproveAndPayPassword] = useState('');
  const [settlementApproveAndPayReasonError, setSettlementApproveAndPayReasonError] = useState('');
  const [settlementApproveAndPayPasswordError, setSettlementApproveAndPayPasswordError] = useState('');

  // BATCH 1 (D) — the single-purpose payout step now re-authenticates too, so it
  // holds its OWN transient password + error. Deliberately separate from the
  // combined action's state: the two steps can be open on different rows, and a
  // credential typed into one must never be submitted by the other.
  const [settlementPayoutPassword, setSettlementPayoutPassword] = useState('');
  const [settlementPayoutPasswordError, setSettlementPayoutPasswordError] = useState('');

  /** Cancel / dismiss: closes the reason step with no request, no mutation and no
   *  approval recorded — an abandoned approval records nothing at all. */
  const closeSettlementApprovalPrompt = () => {
    setSettlementApprovalPrompt(null);
    setSettlementApprovalReason('');
    setSettlementApprovalReasonError('');
  };

  /** Opens the reason step for ONE claim. Records the target only: no request and
   *  no approval until the administrator submits. */
  const promptSettlementApproval = (claimId: string) => {
    setSettlementApprovalReason('');
    setSettlementApprovalReasonError('');
    setSettlementApprovalPrompt({ claimId });
  };

  /**
   * D-2B-B — records the sign-off only. Nothing here pays anything: the route
   * persists the approval with its reason and its audit row, and the payout stays
   * a separate, later action.
   */
  const handleApproveSettlement = async (claimId: string, reason: string) => {
    setActionSuccess('');
    setActionWarning('');
    setDataError('');
    applyConsoleAction({ type: 'begin', key: settlementApprovalActionKey(claimId) });
    try {
      const response = await fetch(`/api/admin/claims/${claimId}/settlement/approve`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ reason }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to record the settlement approval.');
      }
      setActionSuccess(data.message || 'Settlement approval recorded.');
      // PHASE 3 FIX — the approval is durable now, so re-read THE SERVER's
      // readiness immediately. The button stays disabled until this recheck says
      // `ready: true`; the dashboard reload below is not the trigger.
      void refreshSettlementReadiness(claimId);
      fetchDashboardData();
    } catch (e: any) {
      setDataError(e.message);
    } finally {
      applyConsoleAction({ type: 'finish', key: settlementApprovalActionKey(claimId) });
    }
  };

  /**
   * Submits the collected reason. A missing or whitespace-only reason is rejected
   * IN PLACE — the mutation is never reached, exactly as the route would refuse it
   * ('A reason is required to record the approval.') — and the step stays open so
   * the reason can be filled in. On a valid reason the step closes and the TRIMMED
   * reason is submitted, which is the value the route stores. It reaches the
   * approval mutation ONLY: submitting a reason never initiates a payout.
   */
  const confirmSettlementApproval = () => {
    if (!settlementApprovalPrompt) return;
    const { claimId } = settlementApprovalPrompt;
    const reason = settlementApprovalReason;
    if (!reason.trim()) {
      setSettlementApprovalReasonError('A reason is required.');
      return;
    }
    closeSettlementApprovalPrompt();
    handleApproveSettlement(claimId, reason.trim());
  };

  /**
   * D-2B-B — initiates the payout, and only that. The route re-decides
   * eligibility itself (status + durable approval + elapsed settle_at), so the
   * control's disabled state is a courtesy and the server is what refuses; a
   * refusal's `reasons[]` are surfaced verbatim (see settlementRefusalMessage).
   * BATCH 1 (D) — THE REQUEST NOW CARRIES THE OPERATOR'S PASSWORD, NOT AN APPROVAL.
   *
   * The approval is still the claim's own persisted state and is never a value the
   * browser can supply. What IS supplied is the caller's own password, which the
   * server bcrypt-compares against the authenticated administrator's stored hash
   * BEFORE it takes the release lock — so a stolen session alone cannot pay. The
   * value goes in this one request body and nowhere else: never a URL, never a
   * banner, and it is cleared from state as soon as the attempt resolves.
   */
  const handleInitiateSettlementPayout = async (claimId: string, password: string) => {
    setActionSuccess('');
    setActionWarning('');
    setDataError('');
    try {
      const response = await fetch(`/api/admin/claims/${claimId}/settlement/initiate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ password }),
      });
      const data = await response.json().catch(() => null);
      // Single-use per attempt: whatever the outcome, the credential does not stay
      // in state for a retry to replay.
      setSettlementPayoutPassword('');
      if (!response.ok) {
        if (data?.code === 'password_incorrect') {
          setSettlementPayoutPasswordError('Incorrect password.');
        }
        // PHASE 3 — a refusal is persistent and names the exact claim + reason.
        setSettlementRefusalBanner({
          claimId,
          code: String(data?.reason_code || data?.code || 'payout_not_confirmed'),
          message: settlementRefusalMessage(data, 'Failed to initiate payout.'),
        });
        throw new Error(settlementRefusalMessage(data, 'Failed to initiate payout.'));
      }
      // The banner states what was SUBMITTED, never that money has arrived: the
      // provider's outcome is unresolved until reconciliation reports it, so a
      // submitted request is not reported as a completed payout.
      setActionSuccess(data.message || 'Payout initiation submitted — the provider result is not yet confirmed.');
      // The initiation may have finalized the claim or changed a payout row.
      void refreshSettlementReadiness(claimId);
      fetchDashboardData();
    } catch (e: any) {
      setSettlementPayoutPassword('');
      setDataError(e.message);
    } finally {
      // ONLY this claim's initiation key is cleared. A completion here can never
      // clear another claim's in-flight payout, or any other action's marker.
      applyConsoleAction({ type: 'finish', key: settlementInitiateActionKey(claimId) });
    }
  };

  /**
   * D-2B-B BATCH 2 — THE IRREVERSIBLE STEP IS CONFIRMED, NOT CLICKED ONCE.
   *
   * "Initiate payout" moves money, so a single click on the settlement row must
   * not be enough. These three handlers are the whole two-step:
   *   * promptSettlementPayoutConfirmation opens the confirmation for ONE claim
   *     — no request, no status change, no audit row;
   *   * cancelSettlementPayoutConfirmation closes it — still no request;
   *   * confirmSettlementPayout hands the claim to the existing handler, and ONLY
   *     when the reducer grants it, so a second confirmation (or a click while the
   *     first request is still in flight) sends nothing at all.
   * The server remains the authority throughout: it re-decides status, durable
   * approval and the elapsed review window, and its refusal reasons are surfaced
   * verbatim rather than replaced by a sentence the browser invents.
   */
  const promptSettlementPayoutConfirmation = (claimId: string) => {
    // BATCH 1 (D) — never pre-filled and never carried over from a previous row.
    setSettlementPayoutPassword('');
    setSettlementPayoutPasswordError('');
    applyConsoleAction({ type: 'open-payout-confirmation', claimId });
  };

  /** Cancel / dismiss: the step closes, the password is dropped from state and no
   *  request is sent, so an abandoned confirmation records nothing at all. */
  const cancelSettlementPayoutConfirmation = () => {
    setSettlementPayoutPassword('');
    setSettlementPayoutPasswordError('');
    applyConsoleAction({ type: 'cancel-payout-confirmation' });
  };

  /** Confirms the step that is open FOR THIS CLAIM. An empty password is refused
   *  IN PLACE — the request is never sent and the step stays open — and the reducer
   *  still refuses a confirmation for any other claim, or a duplicate while a
   *  payout request for this claim is in flight, so this can never send two
   *  requests. The reducer's refusal closes the step without sending anything; the
   *  password is cleared so a refused duplicate cannot leave a credential behind. */
  const confirmSettlementPayout = (claimId: string) => {
    const password = settlementPayoutPassword;
    if (!password) {
      setSettlementPayoutPasswordError('Your password is required to confirm this payout.');
      return;
    }
    const requested = applyConsoleAction({ type: 'confirm-payout', claimId });
    if (!requested) {
      setSettlementPayoutPassword('');
      return;
    }
    void handleInitiateSettlementPayout(requested, password);
  };

  /**
   * D-2B-B BATCH 4 — "APPROVE & PAY": ONE DECISION, ONE PASSWORD, ONE MONEY PATH.
   *
   * Opens the combined step for ONE claim. Like the other prompts this records
   * the target only: no request, no approval, no payout, and no audit row.
   */
  /**
   * ADM-001 — navigate from a claim's detail drawer to its settlement row.
   *
   * Selects the section that owns the ONLY settlement actions and records which
   * claim was asked for. It writes nothing, approves nothing and cannot initiate
   * a payout: the operator still has to use the existing, password-confirmed
   * controls on that row, through the existing routes.
   */
  const openSettlementRow = (claimId: string) => {
    setSettlementFocusClaimId(claimId);
    setActiveTab('ledger');
  };

  /**
   * ADM-001 — bring the requested row into view once it has rendered.
   *
   * `block: 'center'` only: no `behavior: 'smooth'`, so a reduced-motion
   * preference is honoured by construction (the stylesheet cannot override an
   * explicit smooth option). Runs only when the ledger section is the active
   * one and a claim was actually requested.
   */
  useEffect(() => {
    if (activeTab !== 'ledger' || !settlementFocusClaimId) return;
    const row = document.getElementById(`settlement-row-${settlementFocusClaimId}`);
    if (row) row.scrollIntoView({ block: 'center' });
  }, [activeTab, settlementFocusClaimId, dashboardData]);

  const promptSettlementApproveAndPay = (claimId: string) => {
    setSettlementApproveAndPayReason('');
    setSettlementApproveAndPayPassword('');
    setSettlementApproveAndPayReasonError('');
    setSettlementApproveAndPayPasswordError('');
    setSettlementApproveAndPayPrompt({ claimId });
  };

  /** Cancel / dismiss: the step closes, the password is dropped from state and
   *  nothing is sent. An abandoned combined action records nothing at all. */
  const closeSettlementApproveAndPayPrompt = () => {
    setSettlementApproveAndPayPrompt(null);
    setSettlementApproveAndPayReason('');
    setSettlementApproveAndPayPassword('');
    setSettlementApproveAndPayReasonError('');
    setSettlementApproveAndPayPasswordError('');
  };

  /**
   * Validates IN PLACE, exactly as the route would (a blank reason and an empty
   * password are both 400s), then submits the TRIMMED reason and the password to
   * the combined route. The password is used as that request's body and nowhere
   * else: it is never put in a URL, a banner, an audit field or a log line, and it
   * is cleared from state as soon as the attempt resolves.
   */
  const handleSettlementApproveAndPay = async (claimId: string, reason: string, password: string) => {
    setActionSuccess('');
    setActionWarning('');
    setDataError('');
    applyConsoleAction({ type: 'begin', key: settlementApproveAndPayActionKey(claimId) });
    try {
      const response = await fetch(`/api/admin/claims/${claimId}/settlement/approve-and-pay`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ reason, password }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        // The credential is single-use per attempt: a refused attempt never
        // leaves it sitting in state for a retry to replay.
        setSettlementApproveAndPayPassword('');
        if (data?.code === 'password_incorrect') {
          setSettlementApproveAndPayPasswordError('Incorrect password.');
          setDataError('Incorrect password.');
          return;
        }
        // PARTIAL SUCCESS IS NOT A FAILURE AND IS NOT A SUCCESS. The server may
        // have recorded the approval and still refused/failed the payout; it says
        // which, and this banner repeats that — never "paid", never "nothing
        // happened". The dashboard is refreshed so the row shows the approval.
        if (data?.code === 'payout_not_eligible' || data?.code === 'payout_not_confirmed') {
          setSettlementRefusalBanner({
            claimId,
            code: String(data?.reason_code || data?.code || 'payout_not_confirmed'),
            message: settlementRefusalMessage(data, 'The payout was not confirmed.'),
          });
          setActionWarning(settlementRefusalMessage(data, 'The payout was not confirmed.'));
          // The approval WAS recorded even though the payout failed. Re-read the
          // server's checklist so the remaining blocker is shown, not the old one.
          void refreshSettlementReadiness(claimId);
          fetchDashboardData();
          return;
        }
        throw new Error(settlementRefusalMessage(data, 'Failed to approve and pay.'));
      }
      // "Submitted", never "paid": the provider's per-recipient outcome is what
      // reconciliation reports.
      setActionSuccess(data?.message || 'Approval recorded and payout initiation submitted — the provider result is not yet confirmed.');
      closeSettlementApproveAndPayPrompt();
      void refreshSettlementReadiness(claimId);
      fetchDashboardData();
    } catch (e: any) {
      setSettlementApproveAndPayPassword('');
      setDataError(e.message);
    } finally {
      // ONLY this claim's combined action key is cleared.
      applyConsoleAction({ type: 'finish', key: settlementApproveAndPayActionKey(claimId) });
    }
  };

  /** Submits the combined step. A blank reason or an empty password is refused in
   *  place — the request is never sent — and the step stays open so the missing
   *  input can be supplied. */
  const confirmSettlementApproveAndPay = () => {
    if (!settlementApproveAndPayPrompt) return;
    const { claimId } = settlementApproveAndPayPrompt;
    const reason = settlementApproveAndPayReason.trim();
    const password = settlementApproveAndPayPassword;
    let invalid = false;
    if (!reason) {
      setSettlementApproveAndPayReasonError('A reason is required.');
      invalid = true;
    }
    if (!password) {
      setSettlementApproveAndPayPasswordError('Your password is required to confirm this payout.');
      invalid = true;
    }
    if (invalid) return;
    void handleSettlementApproveAndPay(claimId, reason, password);
  };

  const handleToggleSocialPause = async (paused: boolean) => {
    setActionSuccess('');
    setActionWarning('');
    setDataError('');
    applyConsoleAction({ type: 'begin', key: SOCIAL_PUBLISHING_PAUSE_ACTION_KEY });
    try {
      const response = await fetch('/api/admin/settings/social-publishing-pause', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ paused }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to update social publishing setting');
      }
      setActionSuccess(data.message || 'Setting updated.');
      fetchDashboardData();
    } catch (e: any) {
      setDataError(e.message);
    } finally {
      applyConsoleAction({ type: 'finish', key: SOCIAL_PUBLISHING_PAUSE_ACTION_KEY });
    }
  };

  const handleClearReputation = (phone: string) => {
    setActionSuccess('');
    setActionWarning('');
    setDataError('');

    setConfirmModal({
      title: 'Clear Reputation Flag',
      message: "Are you sure you want to clear this phone number's reputation flag?",
      onConfirm: async () => {
        setAdminActionProcessing(true);
        try {
          const response = await fetch(`/api/admin/reputations/${phone}/clear`, {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${token}`,
            }
          });

          const data = await response.json();
          if (!response.ok) {
            throw new Error(data.error || 'Failed to clear phone reputation');
          }

          setActionSuccess(`Reputation flag manually cleared for finder ${phone}.`);
          fetchDashboardData();
        } catch (e: any) {
          setDataError(e.message);
        } finally {
          setAdminActionProcessing(false);
        }
      }
    });
  };

  const splitsMatch = parseFloat((Number(catFormFinderShare) + Number(catFormAgentShare) + Number(catFormPlatformShare)).toFixed(2)) === parseFloat(Number(catFormTotalFee).toFixed(2));

  // ---------------------------------------------------------------------------
  // PART C — LIVE FEE SPLIT PREVIEW FOR THE CATEGORY FORM
  //
  // The form accepts one customer fee and previews the fixed 33/25/42 payout
  // amounts through the same engine used by the server.
  //
  // This preview calls the SAME `computeRecoveryFee()` the server uses to price a
  // real claim — it is a preview of the authoritative calculation, not a second
  // implementation of it. If this preview and the server ever disagreed, the
  // server is still the authority (the browser is never trusted for money), but
  // because there is only one function they cannot drift.
  //
  // Preview uses the Admin-owned category replacement reference and selected
  // ceiling, matching the authoritative server resolver used at Agent approval.
  // ---------------------------------------------------------------------------
  const enginePreview = useMemo(() => {
    const components = deriveCategoryFeeComponents(Number(catFormTotalFee) || 0, catFormIsSensitive);
    return computeRecoveryFee(
      {
        base_fee: components.base_fee,
        complexity_fee: components.complexity_fee,
        delay_fee: components.delay_fee,
        ceiling_percent: Number(catFormCeilingPercent),
        finder_pct: CATEGORY_PAYOUT_PERCENTAGES.finder,
        agent_pct: CATEGORY_PAYOUT_PERCENTAGES.agent,
        platform_pct: CATEGORY_PAYOUT_PERCENTAGES.platform,
        finder_reward_cap: null,
      },
      Number(catFormReplacementValueReference) > 0 ? Number(catFormReplacementValueReference) : null,
    );
  }, [catFormTotalFee, catFormIsSensitive, catFormReplacementValueReference, catFormCeilingPercent]);

  // The three engine shares always reconcile to the fee by construction (the
  // platform share is the residual), so this is a display of that guarantee.
  const enginePreviewSplitTotal = parseFloat(
    (enginePreview.finderAmount + enginePreview.agentAmount + enginePreview.platformAmount).toFixed(2),
  );
  const kes = (n: number) => `KES ${(Number(n) || 0).toFixed(2)}`;

  // Is an amount actually configured yet? Base + Complexity + Delay is the fee
  // the admin is pricing. Until at least one is non-zero the engine would report
  // KES 0.00 for every share, and printing "KES 0.00" as though it were a
  // computed fee would be a FABRICATED financial value. So the preview says it is
  // not yet calculable instead — it never dresses up an unconfigured form as a
  // real split.
  const catFormAmountEntered = Number(catFormTotalFee) > 0;

  // The single page-level heading + description for whichever section is open,
  // read from the shared nav registry (AD1 — this file's own table is gone).
  const sectionCopy = describeAdminSectionCopy(activeTab);

  // PROGRAMME 1 / WS1 + WS2 + WS5 — the hub rows the Payout Integrity section
  // renders, read from the agent rows of the payload already in hand: this adds
  // no request, and the same pure mapper decides the Agents Hub badge, so one
  // hub cannot be payable on one screen and refused on another. Before the first
  // reading arrives the list is empty, which is the honest state — no rows, no
  // claims — and the table renders no rows rather than an invented verdict.
  //
  // F3 — MISSING IS NOT ZERO, AND ZERO IS NOT MISSING. A payload that carried no
  // agent list and a payload that carried an empty one both produce zero rows, so
  // the LIST'S OWN STATE is read alongside the rows and the section's sentence is
  // chosen from it. When the list was unreadable the section states that in words
  // and prints no count at all: "0 hub row(s) read" under an absent payload would
  // claim this build had learned that there is nothing to see.
  const payoutIntegrityRows = readPayoutIntegrityHubs(dashboardData?.agents);
  // ADM-001 — which claims currently HAVE a Pending Settlements row, and whether
  // that list has actually been loaded. The claim drawer uses both facts so it
  // never promises a navigation target that is not in the payload: "not listed"
  // and "list not loaded" are different states and are worded differently.
  const pendingSettlementClaimIds: string[] = Array.isArray(dashboardData?.pendingSettlements)
    ? dashboardData.pendingSettlements
        .map((row: any) => (typeof row?.claimId === 'string' ? row.claimId : null))
        .filter((id: string | null): id is string => id !== null)
    : [];
  const settlementQueueLoaded = Array.isArray(dashboardData?.pendingSettlements);

  // PHASE 3 FIX — the key includes the fields that can change a readiness
  // condition. Recording an approval flips `hasSettlementApproval`, which changes
  // this key and re-runs the effect even if the dashboard re-read is still in
  // flight. `refreshSettlementReadiness` also runs directly after every settlement
  // mutation, because the server can change state this payload does not expose.
  const settlementReadinessKey = settlementReadinessDependencyKey(
    dashboardData?.pendingSettlements,
  );

  useEffect(() => {
    const ids = settlementReadinessKey ? settlementReadinessKey.split('|') : [];
    const claimIds = ids
      .map((part) => part.split(':')[0] ?? '')
      .filter((claimId) => claimId !== '');
    if (!token || claimIds.length === 0) return;
    for (const claimId of claimIds) {
      void refreshSettlementReadiness(claimId);
    }
    return () => {
      // Invalidate every read started for this key: a response that arrives after
      // the queue changed must not write state for the old generation.
      for (const claimId of claimIds) {
        settlementReadinessRequestIdRef.current[claimId] =
          (settlementReadinessRequestIdRef.current[claimId] ?? 0) + 1;
      }
    };
  }, [token, settlementReadinessKey, dashboardLoadedAt, refreshSettlementReadiness]);
  const payoutIntegritySource = readPayoutIntegritySourceState(dashboardData?.agents);
  const payoutIntegritySummary = summarizePayoutIntegrity(payoutIntegrityRows);
  // The section's own sentence, chosen from the LIST'S state rather than from the
  // row count alone: an unread list states that it is unknown and prints no count.
  const payoutIntegritySentence = describePayoutIntegritySourceSentence(
    payoutIntegritySource,
    payoutIntegritySummary,
  );
  // STEP 7 (GROUP H) — the launch-policy statement, kept word for word from the
  // card this section used to draw, then handed to the board so it is read directly
  // under the table it describes. `dashboardData?.stats` is read with optional
  // chaining: an absent reading must fall through to the "not reported" wording,
  // not throw.
  const payoutPolicyNote = !dashboardData
    ? ''
    : isReported(dashboardData.stats?.payoutIneligibleAgentsCount)
      ? `${inFlightCountLabel(dashboardData.stats?.payoutIneligibleAgentsCount)} registered hub(s) cannot be paid as they stand. The table above states the verdict for every hub in the payload.`
      : 'This server build does not report how many hubs the launch policy refuses. The table above is the statement of record — read it as unknown, not as zero.';

  // UX-14 — the admin authentication gate's single "a request is in flight"
  // flag. The credential step and the 2FA step are mutually exclusive, so the
  // submit control, the form's aria-busy state and the disabled state all read
  // this one derived value instead of repeating the same ternary three times.
  // Presentation only: both underlying flags (`authLoading`, `twoFactorLoading`)
  // already existed and remain the only thing that gates the two network calls.
  const isAuthBusy = pendingTwoFactorToken ? twoFactorLoading : authLoading;

  // STAGE 4B (F-01, F-02, F-03, F-04) — THE FOUR DYNAMIC "ATTENTION" CARDS ARE GONE.
  //
  // They were a second, half-connected implementation of the same idea as the
  // "Needs attention" panel below, and each was wrong in a way the static cards
  // were not:
  //   * "Pending Settlements" duplicated that panel's settlement card verbatim,
  //     from the same array length;
  //   * "Open Disputes" counted `disputes.length` — every dispute, resolved ones
  //     included — and opened `review`, which holds items, not disputes;
  //   * "Payment Strikes" read `dashboardData.paymentStrikes`, a key this
  //     dashboard has never published, so it could never render at all;
  //   * "Unresolved Payouts" read `agents[].payoutStatus`, which the admin agent
  //     view does not expose, so it could never render either — and the
  //     authoritative figure was already on the panel.
  //
  // They were also the only React keys on this screen built from a live count, so
  // every count change remounted the card: focus loss, a restarting transition and
  // no stable identity. With them gone, every list on the Overview is keyed by a
  // real record id.
  //
  // Nothing was replaced: the surviving cards are the ones that were already
  // correct — including the disputes card on the panel, which reads the server's
  // `stats.disputesOpenCount` and opens `disputes` — so each figure now appears
  // exactly once, from one source.

  return (
    <div className="r4m-admin-workspace w-full fade-in">
      
      {/* 1. SECURE ADMIN AUTHENTICATION GATE — restyled in UX-14.
          This is the ONLY unauthenticated surface in this file. Everything below
          it is gated on `token` (the Admin Console) and belongs to UX-15: it is
          deliberately untouched by this batch.

          UX-14 IS PRESENTATION ONLY. It changes none of:
            * the authentication protocol — the same two endpoints are called in
              the same order with byte-identical bodies (`/api/auth/admin-login`
              with { username, passcode }; `/api/auth/admin-login/verify-2fa`
              with { pendingToken, code });
            * the security model — the same bearer token the server returns is
              handed to the same `setToken` (localStorage `admin_token` in
              App.tsx). No second storage mechanism, no second credential field,
              no client-side authorisation, and no change to the 2FA branch, the
              rate limiting, the session expiry or the server-side role checks;
            * the route architecture — this remains the `/console` gate, shown
              only while there is no admin token (see src/App.tsx).

          What it changes is hierarchy, control semantics, the type/colour/
          radius/elevation vocabulary and the copy in both languages — entirely
          by adopting primitives and tokens that already exist (`Button`,
          `Input`, `Banner`, the `--appearance-*` tokens, the type/radius/
          elevation ladders), exactly as UX-07 did for customer authentication
          and UX-11 did for agent sign-in.

          The OFFICIAL Return4me wordmark stays the brand mark (never replaced by
          text pretending to be a logo, and never by the generic shield), and
          this heading stays the ONE <h1> on the page while no token exists. */}
      {!token && (
        <div className="mx-auto w-full max-w-md space-y-6 rounded-panel border border-[var(--appearance-border)] bg-[var(--appearance-surface)] p-6 shadow-raised sm:p-8">
          {/* UX-14 · A — identity, then what this page is, then who may use it.
              No slogan, no reassurance, no security claim the system cannot back
              up: the sentence in the middle is the existing one, verbatim. */}
          <div className="space-y-3 text-center">
            <img
              src="/assets/logo_wordmark_transparent.png"
              alt="Return4me"
              className="mx-auto h-12 w-auto max-w-full object-contain sm:h-14"
              referrerPolicy="no-referrer"
            />
            <p className="text-caption font-extrabold uppercase tracking-widest text-[var(--appearance-text-muted)]">
              {'Return4me administration'}
            </p>
            <h1 className="text-section font-extrabold tracking-tight text-[var(--appearance-text-primary)]">
              {'Admin Authentication'}
            </h1>
            <p className="mx-auto max-w-sm text-body leading-relaxed text-[var(--appearance-text-muted)]">
              {'Access restricted strictly to platform executives and vetted managers.'}
            </p>
          </div>

          {/* UX-14 · C — authentication feedback in ONE live region. `Banner
              kind="error"` supplies role="alert" + aria-live="assertive" and the
              appearance tokens, exactly as UX-11 uses it on the agent sign-in.
              It stays a FORM-level banner and never a per-field error: the
              existing semantics never say WHICH credential was wrong, and UX-14
              adds no such disclosure. No native alert()/prompt()/confirm() is
              used anywhere in this gate. */}
          {authError && (
            <Banner kind="error">
              <span>{authError}</span>
            </Banner>
          )}

          {/* UX-14 · B — the credential step, then the existing 2FA code step.
              Same two branches, same handlers, same endpoints, byte-identical
              bodies and the same required/maxLength/autoFocus semantics as
              before — only the controls move onto the shared `Input` primitive
              (44px control, real label→control association, autofill semantics,
              tokenised focus and error surfaces). */}
          <form
            onSubmit={pendingTwoFactorToken ? handleTwoFactorVerify : handleAdminAuth}
            className="space-y-4"
            aria-busy={isAuthBusy || undefined}
          >
            {!pendingTwoFactorToken ? (
              <>
                <Input
                  id="admin-username"
                  label={'Admin Username'}
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="admin"
                  required
                  disabled={authLoading}
                  autoFocus
                />

                <Input
                  id="admin-passcode"
                  label={'Access Password'}
                  type="password"
                  showPasswordToggle
                  autoComplete="current-password"
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder="••••••••"
                  required
                  disabled={authLoading}
                />
              </>
            ) : (
              <div className="space-y-2">
                <Input
                  id="admin-2fa-code"
                  label={
                    '6-Digit Authenticator Code'
                  }
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  autoFocus
                  maxLength={6}
                  value={twoFactorCode}
                  onChange={(e) => setTwoFactorCode(e.target.value)}
                  placeholder="123456"
                  required
                  disabled={twoFactorLoading}
                />
                {/* The same escape hatch the gate already had, now on the shared
                    Button so it keeps a 44px target and a tokenised hover/focus
                    state. It is a tertiary action (ghost), not a second CTA. */}
                <Button
                  type="button"
                  variant="ghost"
                  size="md"
                  className="w-full"
                  onClick={() => { setPendingTwoFactorToken(null); setTwoFactorCode(''); setAuthError(''); }}
                >
                  {'Back to password'}
                </Button>
              </div>
            )}

            {/* UX-14 · D — ONE dominant action. It is the same single submit the
                gate already had: same handler, same endpoints, same payloads.
                `loading` disables the control, so an accidental double submission
                is impossible, and the spinner + label keep the button's height
                and width fixed (size="lg" = 52px), so nothing jumps. */}
            <Button
              type="submit"
              variant="primary"
              size="lg"
              loading={isAuthBusy}
              className="w-full"
            >
              {pendingTwoFactorToken
                ? (twoFactorLoading
                    ? ('Verifying…')
                    : ('Verify Code'))
                : (authLoading
                    ? ('Signing in…')
                    : ('Unlock System Console'))}
            </Button>
          </form>
        </div>
      )}

      {/* 2. DISTINCT LOADING / ERROR / EMPTY STATES
          UX-15A — the three authenticated dashboard states now sit on the
          shared primitives and the appearance tokens. Presentation only: the
          same conditions, the same loader, the same copy and the same retry
          handler (fetchDashboardData) as before — no new state, no new request
          and no change to the dashboard data contract. */}
      {token && dashboardLoading && !dashboardData && (
        <div className="flex flex-col items-center justify-center py-20 space-y-4">
          <Spinner
            size={ICON_SIZE.feature}
            label="Fetching console dashboard statistics..."
            className="text-[var(--appearance-primary)]"
          />
          <p className="text-caption font-semibold uppercase tracking-wider animate-pulse text-[var(--appearance-text-muted)]">
            Fetching console dashboard statistics...
          </p>
        </div>
      )}

      {token && !dashboardData && dataError && (
        <div className="max-w-md mx-auto my-8 space-y-4">
          <Banner kind="error">
            <h2 className="text-heading">Failed to Load Dashboard</h2>
            <p className="mt-1">{dataError}</p>
          </Banner>
          <Button
            variant="primary"
            size="md"
            onClick={fetchDashboardData}
            className="w-full"
          >
            Retry Connection
          </Button>
        </div>
      )}

      {token && !dashboardLoading && !dashboardData && !dataError && (
        <div className="max-w-md mx-auto my-8">
          <EmptyState
            icon={HelpCircle}
            title="No Dashboard Data Available"
            description="The console returned no statistical or audit record metrics at this time."
            action={
              <Button variant="primary" size="md" onClick={fetchDashboardData}>
                Retry Fetching
              </Button>
            }
          />
        </div>
      )}

      {/* 3. ADMIN DASHBOARD WORKSPACE */}
      {token && dashboardData && (
        <div className="r4m-admin-console space-y-6 fade-in">
          
          {/* The console's page-level heading is the section title band further
              down (inside the sidebar shell). The old standalone 3xl title
              living here was removed in Batch 1 so there is exactly ONE <h1>
              on the page and it names the section actually open. */}
          {/* §10 — "Signed in as". Only what the authenticated session actually
              carries is shown: the username claim from the admin token, or the
              generic word "Administrator" when the session carries none. No
              name, email, avatar, last-login or location is invented, and the
              token itself is never rendered. Sign out clears the session
              exactly as the navbar logout does (setToken(null)); the server-side
              revocation path is unchanged. */}
          <div className="r4m-admin-identity-bar flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-panel border border-[var(--appearance-border)] bg-[var(--appearance-surface)] px-4 py-3.5 shadow-sm">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-10 h-10 rounded-standard bg-[var(--appearance-primary)] text-[var(--appearance-primary-foreground)] flex items-center justify-center shrink-0">
                <ShieldCheck size={ICON_SIZE.emphasis} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-caption font-extrabold uppercase tracking-widest text-[var(--appearance-text-muted)]">Administrator</p>
                <p className="text-heading font-extrabold text-[var(--appearance-text-primary)] truncate">{adminLabel}</p>
                <p className="text-caption text-[var(--appearance-text-muted)]">
                  {adminIdentity.role ? `Signed in · role ${adminIdentity.role}` : 'Signed in · active console session'}
                </p>
              </div>
            </div>
            {/* UX-15B — the hand-built control is now the shared Button. Same
                action (setToken(null)), same session semantics, and size="md"
                (44px) so it meets the interaction floor. STEP 3 keeps this band
                deliberately: it is the console's own, tested identity + sign-out
                contract (adminConsoleUx15.test.ts), and the drawn header band
                above it states the same identity once. */}
            <Button
              variant="outline"
              size="md"
              onClick={() => setToken(null)}
              className="self-start sm:self-auto shrink-0"
            >
              {'Sign out'}
            </Button>
          </div>

          {actionSuccess && <Banner kind="success">{actionSuccess}</Banner>}

          {/* Social media publishing emergency stop — global, server-enforced,
              deliberately visible on every tab rather than tucked into
              settings. See isSocialPublishingPaused() in server.ts: every
              broadcast call site checks this before posting, and a failed
              check fails safe (treated as paused). */}
          <div className="r4m-admin-emergency-control r4m-admin-emergency-control--social flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--appearance-border)] bg-[var(--appearance-surface)] px-4 py-3 shadow-sm">
            <span className="flex items-center gap-2.5 min-w-0">
              <ShieldAlert size={ICON_SIZE.ui} aria-hidden="true" className="shrink-0 text-[var(--appearance-text-muted)]" />
              <span className="text-body font-bold text-[var(--appearance-text-primary)]">Social Media Publishing</span>
              <Badge variant={dashboardData.socialPublishingPaused ? 'danger' : 'success'}>
                {dashboardData.socialPublishingPaused ? 'Paused — no new posts' : 'Active'}
              </Badge>
            </span>
            <Button
              variant={dashboardData.socialPublishingPaused ? 'secondary' : 'danger'}
              size="sm"
              loading={isActionInFlight(consoleActions.inFlight, SOCIAL_PUBLISHING_PAUSE_ACTION_KEY)}
              onClick={() => handleToggleSocialPause(!dashboardData.socialPublishingPaused)}
            >
              {dashboardData.socialPublishingPaused ? 'Resume Publishing' : 'Pause All Publishing'}
            </Button>
          </div>


          {/* The other five emergency pause scopes — reports, claims,
              payments, payouts, handovers. Same server-enforced, fail-safe
              pattern as the social-publishing stop above (see
              PAUSABLE_SCOPES / isPlatformOperationPaused in server.ts), just
              rendered as a compact grid since there are five of them. */}
          {pauseStatuses && (
            <div className="r4m-admin-pause-grid grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {([
                ['reports', 'New Reports'],
                ['claims', 'New Claims'],
                ['payments', 'Payments'],
                ['payouts', 'Payouts'],
                ['handovers', 'Handovers'],
              ] as const).map(([scope, label]) => {
                const isPaused = !!pauseStatuses[scope];
                const isBusy = isActionInFlight(consoleActions.inFlight, pauseScopeActionKey(scope));
                return (
                  <div
                    key={scope}
                    className="r4m-admin-pause-card flex items-center justify-between gap-2 rounded-xl border border-[var(--appearance-border)] bg-[var(--appearance-surface)] px-3.5 py-2.5 shadow-sm"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <ShieldAlert size={ICON_SIZE.metadata} aria-hidden="true" className="shrink-0 text-[var(--appearance-text-muted)]" />
                      <span className="text-caption font-bold text-[var(--appearance-text-primary)]">{label}</span>
                      <Badge variant={isPaused ? 'danger' : 'success'}>{isPaused ? 'Paused' : 'Active'}</Badge>
                    </span>
                    <Button
                      variant={isPaused ? 'secondary' : 'danger'}
                      size="sm"
                      loading={isBusy}
                      onClick={() => handleTogglePause(scope, !isPaused)}
                      className="shrink-0"
                    >
                      {isPaused ? 'Resume' : 'Pause'}
                    </Button>
                  </div>
                );
              })}
            </div>
          )}

          {actionWarning && <Banner kind="warning">{actionWarning}</Banner>}

          {dataError && <Banner kind="error">{dataError}</Banner>}

          {/* BATCH 3 — STALE-DATA STATE. A refresh that fails while figures are
              already on screen is NOT a licence to show zeros and does not clear
              what the server did report: the last successful reading stays, and
              this banner states plainly that it is an older reading. role="alert"
              comes from Banner's warning kind, so this is announced, not merely
              drawn. Retry re-issues the same GET — no polling, no new endpoint. */}
          {dashboardStale && dashboardData && (
            <Banner kind="warning">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p>
                  {dashboardLoadedAt
                    ? `The figures below are the last successful reading, taken at ${new Date(dashboardLoadedAt).toLocaleTimeString()}. The most recent refresh failed, so they may be out of date.`
                    : 'The figures below are the last successful reading. The most recent refresh failed, so they may be out of date.'}
                </p>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={fetchDashboardData}
                  loading={dashboardLoading}
                  className="shrink-0 self-start"
                >
                  {'Retry refresh'}
                </Button>
              </div>
            </Banner>
          )}

          {/* REQUEST 05 / SECTION 11 - ADMIN SIDEBAR SHELL
              The sections below are exactly the sections that already existed.
              Each one maps to a real admin endpoint; nothing was invented for
              the sidebar, and no section was added for a feature the backend
              does not have. Desktop (lg+): a persistent, sticky left sidebar.
              Below lg this <nav> is not presented at all — STAGE 3B moved the
              small-screen navigation into the shared `MobileDrawer`, so exactly
              one navigation exists per viewport and a phone never gets a cramped
              fixed sidebar. The layout rules live in .r4m-admin-nav
              (src/index.css). */}
          <div
            className="lg:grid lg:grid-cols-[236px_minmax(0,1fr)] lg:gap-8 lg:items-start r4m-admin-shell r4m-admin-layout"
            data-sidebar={sidebarCollapsed ? 'collapsed' : 'expanded'}
          >
          {/* STAGE 3B — the desktop sidebar shell. `AdminSidebar` renders nothing
              below lg (`hidden lg:flex`), so at those widths the <nav> inside it
              is not presented either and `MobileDrawer` is the ONE navigation.
              `data-sidebar` on the grid drives the collapsed rail in
              src/index.css; the aria-current markers and handlers below are
              unchanged, so the collapse is presentation only. */}
          <AdminSidebar
            collapsed={sidebarCollapsed}
            onToggleCollapsed={() => setSidebarCollapsed((previous) => !previous)}
          >
          <nav
            className="r4m-admin-nav flex border-b border-[var(--appearance-border)] overflow-x-auto scrollbar-none"
            aria-label="Admin sections"
          >
            {ADMIN_NAV_GROUPS.map((group) => (
              <React.Fragment key={group.id}>
                <AdminNavGroupLabel>{group.label}</AdminNavGroupLabel>
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveTab(item.id)}
                      aria-current={active ? 'page' : undefined}
                      className={`py-3 px-6 text-caption font-bold transition border-b-2 -mb-px flex items-center space-x-1.5 shrink-0 ${
                        active
                          ? 'border-[var(--appearance-primary)] text-[var(--appearance-text-primary)] font-extrabold'
                          : 'border-transparent text-[var(--appearance-text-muted)] hover:text-[var(--appearance-text-primary)]'
                      }`}
                    >
                      <Icon size={ICON_SIZE.metadata} aria-hidden="true" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </React.Fragment>
            ))}
          </nav>
          </AdminSidebar>
          <div className="space-y-6 min-w-0 r4m-admin-content-column">

          {/* STAGE 3B — the mobile navigation trigger. Below lg the sticky
              sidebar column is not presented, so this is the only route to
              another section; at lg and up it disappears and the sidebar is
              always on screen. It is a real control (sets `mobileNavOpen`),
              never a decorative affordance. */}
          <div className="lg:hidden">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setMobileNavOpen(true)}
              aria-expanded={mobileNavOpen}
              aria-controls={ADMIN_MOBILE_DRAWER_ID}
            >
              <Menu size={ICON_SIZE.ui} aria-hidden="true" />
              <span>Sections</span>
            </Button>
          </div>

          {/* BATCH B0 — contextual top bar. Shows the current section (from the
              shared nav registry), the existing stale-data flag, and the
              existing refresh handler. Presentation only: no new data, no new
              endpoint, no invented environment indicator. */}
          <AdminTopBar
            activeSection={activeTab}
            dashboardStale={dashboardStale && !!dashboardData}
            dashboardLoading={dashboardLoading}
            onRefresh={fetchDashboardData}
          />

          {/* PAGE TITLE — the console's ONE page-level <h1>. The old 3xl title
              above the sidebar was removed, so this band is the single heading
              owner; its title and description come from the shared nav registry
              and change with the active section. The
              the global refresh control lives in the contextual top bar, where
              it refreshes the console payload without duplicating an action here. */}
          <div className="r4m-admin-page-heading flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-3 border-b border-[var(--appearance-border)]">
            <div className="space-y-1 min-w-0">
              {/* UX-15B — the heading's approved semantic contract: the type
                  ladder's subsection step on small screens and its section step
                  from sm up (20/28 → 24/32) — exactly the text-xl → text-2xl
                  pair it replaces, now on the UX-01 ladder. This is still the
                  console's ONE page-level <h1>. */}
              <h1 className="text-subsection sm:text-section font-extrabold tracking-tight text-[var(--appearance-text-primary)]">
                {sectionCopy.title}
              </h1>
              <p className="text-body text-[var(--appearance-text-muted)] leading-relaxed max-w-2xl">{sectionCopy.description}</p>
            </div>
          </div>

          {/* ==================================================================
              UX-15C / UX-15D — THE SECTION PANELS NOW SPEAK THE DESIGN SYSTEM.

              The nine authenticated panels below (stats, agents, found items,
              disputes, claims, lost reports, ledger, review, categories,
              strikes) were the last surface in the product still mixing the
              pre-UX-01 vocabulary: `stone-*` / `red-*` palettes, literal
              `bg-white` cards, `brand-*` / `canvas-*` surfaces that never flipped
              in the dark theme, off-ladder `text-[9px]` / `[10px]` / `[11px]`
              captions, and icons sized by magic numbers.

              EVERYTHING BELOW IS PRESENTATION ONLY. Not one section, key,
              filter, condition, loop, table column, handler, API call, payload
              or permission changed. What moved:
                * type       -> the UX-01 ladder (text-caption / text-body /
                                text-body-large / text-heading / text-section,
                                every step size-preserving versus the class it
                                replaced);
                * surface    -> --appearance-surface / -surface-muted;
                * text       -> --appearance-text-primary / -secondary / -muted;
                * rule       -> --appearance-border;
                * status     -> --appearance-danger / -warning / -success;
                * actions    -> the shared Button where the element is a true
                                action (navigation tabs, disclosure controls and
                                filter chips deliberately stay native buttons);
                * icons      -> ICON_SIZE, so no icon is sized by a literal;
                * dark mode  -> every migrated surface now flips with
                                html[data-theme='dark'].
              ================================================================== */}

          {/* TAB CONTENT 1: STATS WORKSPACE */}
          {activeTab === 'stats' && (
            <div className="r4m-admin-page r4m-admin-page--stats space-y-6">
              {/* STAGE 4B — THE OVERVIEW IS FOUR CONTAINED ZONES.
                  AdminView keeps what only it can own: the dashboard fetch and its
                  coalescing/sequence-number guard, the stale-and-retry behaviour,
                  the dashboard data state, the active-tab routing and every
                  permission check. The four components below receive that
                  read-only payload and a navigation callback through props; none
                  of them fetches, writes or decides anything. */}

              {/* Z0 — READING PROVENANCE (Batch 3). Every figure below carries the
                  time of the reading it came from, and a background refresh is
                  stated in prose (aria-live) rather than replacing the figures
                  with a spinner: an operator mid-read must never lose the numbers
                  they were looking at, and must never have to guess their age. */}
              <OverviewStatusStrip
                dashboardData={dashboardData}
                dashboardLoadedAt={dashboardLoadedAt}
                dashboardStale={dashboardStale}
                dashboardLoading={dashboardLoading}
              />

              {/* The command header provides a deliberate entry point into the
                  three highest-use workspaces. It is navigation only: every
                  shortcut targets an existing section and the queue/finance
                  figures below remain the authoritative operational readout. */}
              <OverviewDashboardHeader onOpenSection={setActiveTab} />

              <section className="rounded-panel border border-[var(--appearance-border)] bg-[var(--appearance-surface)] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3" aria-labelledby="overview-publication-link-title">
                <div className="min-w-0 space-y-1">
                  <h2 id="overview-publication-link-title" className="text-body font-bold text-[var(--appearance-text-primary)]">Publication activity</h2>
                  <p className="text-caption text-[var(--appearance-text-muted)]">Review posts awaiting approval, platform outcomes and publication history. Each platform requires its own Admin approval.</p>
                </div>
                <Button type="button" variant="secondary" size="sm" onClick={() => setActiveTab('social')} className="shrink-0">
                  Open publication activity <ArrowRight size={ICON_SIZE.metadata} aria-hidden="true" />
                </Button>
              </section>

              {/* Z1 — NEEDS ATTENTION (B1/B2/B3/B4/B5). The Overview is opened to
                  decide what to do next, so the queues an administrator can act on
                  come first, each as ONE card: the figure (formatted by the shared
                  read-out module, so an unreported value is an em dash and never a
                  zero), what the figure counts in plain words, and the control
                  that opens the section holding the rows behind it — a count is
                  never a dead end.

                  Every figure here already exists in this tab's payload: the
                  validated stats block, the settlement array and the item flags
                  this console renders elsewhere. No new endpoint, no polling, no
                  second request. */}
              <OverviewAttentionZone
                dashboardData={dashboardData}
                onOpenSection={setActiveTab}
              />
              {/* Z2 — MONEY. The headline grid is terminal-state figures; "Money in
                  flight" is money attached to a claim that has moved on. The escrow
                  AMOUNT and the escrow COUNT stay two separate cards under two
                  labels, and the in-flight figures stay three separately labelled
                  facts: nothing here is summed into an "available funds" number. */}
              <div className="grid grid-cols-1 2xl:grid-cols-[minmax(0,1.5fr)_minmax(320px,1fr)] gap-5 items-start">
                <div className="min-w-0 space-y-5">
                  <OverviewMoneyZone
                    dashboardData={dashboardData}
                    totalRevenueLabel={t.totalRev}
                    amountLabel={inFlightAmountLabel}
                  />
                </div>
                <div className="min-w-0">
                  {/* Recent ledger activity stays beside the financial summary on wide screens. */}
                  <OverviewActivityZone
                    dashboardData={dashboardData}
                    onOpenLedger={() => setActiveTab('ledger')}
                  />
                </div>
              </div>

            </div>
          )}

          {/* TAB CONTENT 2: AGENTS VETTING & DIRECTORY */}
          {activeTab === 'agents' && (
            <div className="r4m-admin-page r4m-admin-page--agents space-y-6">
              <AdminSnapshotFreshness section="Agent Hub" loadedAt={dashboardLoadedAt} loading={dashboardLoading} stale={dashboardStale} />
              <div className="r4m-admin-workspace-metrics" role="group" aria-label="Agent directory quick filters">
                <button type="button" className="r4m-admin-workspace-metric" aria-pressed={agentStatusFilter === 'all'} onClick={() => setAgentStatusFilter('all')}>
                  <span className="r4m-admin-workspace-metric__label">All agents</span><strong className="r4m-admin-workspace-metric__value">{dashboardData.agents.length}</strong><span className="r4m-admin-workspace-metric__hint">Show the full directory</span>
                </button>
                <button type="button" className="r4m-admin-workspace-metric" aria-pressed={agentStatusFilter === 'pending'} onClick={() => setAgentStatusFilter('pending')}>
                  <span className="r4m-admin-workspace-metric__label">Pending approval</span><strong className="r4m-admin-workspace-metric__value">{dashboardData.agents.filter((agent: any) => agent.status === 'pending').length}</strong><span className="r4m-admin-workspace-metric__hint">Applications to review</span>
                </button>
                <button type="button" className="r4m-admin-workspace-metric" aria-pressed={agentStatusFilter === 'active'} onClick={() => setAgentStatusFilter('active')}>
                  <span className="r4m-admin-workspace-metric__label">Active hubs</span><strong className="r4m-admin-workspace-metric__value">{dashboardData.agents.filter((agent: any) => agent.status === 'active').length}</strong><span className="r4m-admin-workspace-metric__hint">Status only; live eligibility still applies</span>
                </button>
                <button type="button" className="r4m-admin-workspace-metric" aria-pressed={agentStatusFilter === 'suspended'} onClick={() => setAgentStatusFilter('suspended')}>
                  <span className="r4m-admin-workspace-metric__label">Suspended hubs</span><strong className="r4m-admin-workspace-metric__value">{dashboardData.agents.filter((agent: any) => agent.status === 'suspended').length}</strong><span className="r4m-admin-workspace-metric__hint">Require operator attention</span>
                </button>
              </div>
              {/* Search & Filters */}
              <div className="min-w-0 rounded-panel border border-[var(--appearance-border)] bg-[var(--appearance-surface)] p-3 sm:p-4 shadow-sm flex flex-col sm:flex-row gap-3 sm:items-end">
                <Input
                  label={'Search agents'}
                  hideLabel
                  type="text"
                  value={agentSearch}
                  onChange={(e) => setAgentSearch(e.target.value)}
                  placeholder={'Search by business name, phone, email, till...'}
                  className="flex-1"
                />
                <Select
                  label={'Filter by agent status'}
                  hideLabel
                  value={agentStatusFilter}
                  onChange={(e) => setAgentStatusFilter(e.target.value)}
                  className="sm:w-60"
                >
                  <option value="all">{'All Statuses'}</option>
                  <option value="pending">{'Pending Approval'}</option>
                  <option value="active">{'Active Hubs'}</option>
                  <option value="suspended">{'Suspended Hubs'}</option>
                </Select>
                {/* The drawn filter card ends with a control of its own at this
                    edge (the artboard prints `Export CSV`, which no endpoint in
                    this build provides). `Clear filters` takes that slot: it is the
                    one control this directory actually has, and it keeps the
                    loaded-hub statement inside the table's own footer strip. */}
                {(agentSearch.trim() || agentStatusFilter !== 'all') && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => { setAgentSearch(''); setAgentStatusFilter('all'); }}
                  >
                    {'Clear filters'}
                  </Button>
                )}
              </div>

              {/* Agent List */}
              {(() => {
                const filteredAgents = filterAdminAgents(dashboardData.agents, {
                  search: agentSearch,
                  status: agentStatusFilter,
                });

                if (filteredAgents.length === 0) {
                  return (
                    <EmptyState
                      icon={Users}
                      title={dashboardData.agents.length === 0 ? 'No agents registered yet' : 'No agents match these filters'}
                      description={dashboardData.agents.length === 0
                        ? 'When an agent registers, their application will appear in this directory.'
                        : 'Try another search term or status, or clear the current filters.'}
                      action={(agentSearch.trim() || agentStatusFilter !== 'all') ? (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => { setAgentSearch(''); setAgentStatusFilter('all'); }}
                        >
                          {'Clear filters'}
                        </Button>
                      ) : undefined}
                    />
                  );
                }

                const page = paginateAgentHubRows(filteredAgents, agentPage);
                // Which hub the panel shows. `undefined` means nobody has chosen
                // yet, so it is the first hub these filters return - the
                // drawing's own opening state. A choice the current filters no
                // longer show also falls back to that first hub, so the panel
                // never describes a row that is not in the table beside it.
                const firstAgentId = ((filteredAgents[0] as any)?.id as string | undefined) ?? null;
                const chosenId =
                  selectedAgentId && filteredAgents.some((agent: any) => agent.id === selectedAgentId)
                    ? selectedAgentId
                    : null;
                const selectedId = selectedAgentId === null ? null : chosenId ?? firstAgentId;
                const selectedAgent =
                  filteredAgents.find((agent: any) => agent.id === selectedId) ?? null;
                const detailsAgent =
                  dashboardData.agents.find((agent: any) => agent.id === expandedAgentId) ?? null;

                return (
                  <div className="space-y-3">
                    {/* STEP 8 (GROUP H - item 7) — the drawn board: the hub table's
                        card and the panel beside it, in the shared
                        `.r4m-admin-case-board` grid the Disputes and Payout
                        Integrity boards already use. */}
                    <div className="r4m-admin-case-board">
                      <AgentHubTable
                        rows={page.rows}
                        regionLabel={'Agent hubs in this directory'}
                        selectedId={selectedId}
                        onSelect={(row) => {
                          const rowId = (row as any)?.id;
                          if (typeof rowId === 'string' && rowId) {
                            setSelectedAgentId(rowId);
                            // The full record below the board belongs to one hub:
                            // moving the selection must not leave it describing a
                            // different one than the panel above it.
                            setExpandedAgentId((current) =>
                              current !== null && current !== rowId ? null : current,
                            );
                          }
                        }}
                        footer={
                          <div className="flex w-full flex-wrap items-center justify-between gap-2">
                            <span>{agentHubRowWindowText(page)}</span>
                            <span className="flex flex-wrap items-center gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                disabled={page.page <= 1}
                                aria-label={'Show the previous page of hubs'}
                                onClick={() => setAgentPage(page.page - 1)}
                              >
                                {'Previous'}
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                disabled={page.page >= page.pageCount}
                                aria-label={'Show the next page of hubs'}
                                onClick={() => setAgentPage(page.page + 1)}
                              >
                                {'Next'}
                              </Button>
                            </span>
                          </div>
                        }
                        emptyMessage={'No loaded hubs match the current filters.'}
                      />

                      <AdminAgentHubDetail
                        agent={selectedAgent}
                        busy={adminActionProcessing}
                        onClose={() => setSelectedAgentId(null)}
                        onOpenDetails={() =>
                          setExpandedAgentId(selectedAgent ? (selectedAgent as any).id : null)
                        }
                        onApprove={handleApproveAgent}
                        onSuspend={handleSuspendAgent}
                        onWarn={openAgentWarnDialog}
                      />
                    </div>

                    {/* The drawing's `View full details and photos` frame. The drawn
                        board's rows carry no expander, so the hub's own record -
                        photographs, coordinates, service geography, the items it is
                        holding and its decision controls - opens in its own card
                        BELOW the board instead of expanding inside the list. The
                        markup is the card that used to expand inline (unchanged),
                        its own `Hide Details` control closes it, and the verification
                        photographs are still fetched for this one hub only
                        (GET /api/admin/agents/:id/documents). */}
                    {detailsAgent !== null && (
                      <section className="min-w-0" aria-label={'Agent hub full details'}>
                        {[detailsAgent].map((agent: any) => {
                      const isExpanded = expandedAgentId === agent.id;
                      // PROGRAMME 1 / WS1 + WS5 — this hub's payout verdict and
                      // what it is still owed, read from the row already in hand
                      // by the same pure mapper the Payout Integrity table uses.
                      const payoutVerdict = readPayoutIntegrityHubRow(agent);
                      const hasCoordinates = hasUsableCoordinates(agent.latitude, agent.longitude);
                      return (
                        <div 
                          key={agent.id} 
                          className="r4m-admin-agent-card bg-[var(--appearance-surface)] border border-[var(--appearance-border)] rounded-2xl shadow-sm hover:shadow-md transition overflow-hidden"
                        >
                          {/* Core Row Header */}
                          <div className="r4m-admin-agent-card__header p-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                            <div className="min-w-0 w-full flex-1 space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <Badge variant={agent.status === 'active' ? 'success' : agent.status === 'pending' ? 'warning' : 'danger'}>
                                  {agent.status}
                                </Badge>
                                {/* Operational data-quality flag, not a failure:
                                     this hub's location still needs a manual
                                     geocoding pass. `warning` is the
                                     action-required severity; `danger` stays
                                     reserved for suspensions and payout
                                     refusals in this row. */}
                                {agent.needs_manual_geocoding && (
                                  <Badge variant="warning">Needs Geocoding</Badge>
                                )}
                                <Badge variant="code">ID: {agent.id}</Badge>
                                {/* PROGRAMME 1 / WS1 + WS2 — can this hub be paid
                                    as it stands? The verdict is the server's own,
                                    rendered by the shared mapper: a verdict this
                                    console cannot read is neutral-and-explicit,
                                    never green, and an eligible hub is never
                                    described as verified — only that its format
                                    and method pass the launch policy. */}
                                {payoutVerdict && (
                                  <Badge variant={payoutVerdict.eligible ? 'success' : payoutVerdict.verdictUnreadable ? 'neutral' : 'danger'} className="min-w-0 max-w-full whitespace-normal break-words">
                                    {payoutVerdict.riskLabel}
                                  </Badge>
                                )}
                              </div>
                              <h3 className="break-words text-heading font-extrabold text-[var(--appearance-text-primary)]">{agent.business_name}</h3>
                              <p className="text-[var(--appearance-text-muted)] text-caption line-clamp-1">{agent.location_address}</p>
                            </div>

                            <div className="flex items-center gap-3 self-stretch md:self-auto justify-between md:justify-end">
                              {/* PROGRAMME 1 / WS5 — MISSING IS NOT ZERO. This
                                  block used to zero-default this hub's earnings,
                                  so a figure the server did not report read as
                                  "KES 0 earned" — a money-shaped claim about a
                                  hub's earnings. The read-out module states the
                                  missing marker instead, and a genuine 0 still
                                  reads as 0. "Owed, not yet paid" is the separate
                                  fact (pending payout rows), and an unstatable
                                  total is said in words, never as a smaller sum. */}
                              <div className="text-right hidden md:block">
                                <div className="text-caption font-bold text-status-success">
                                  {isReported(agent.total_earned)
                                    ? `${formatKesAmount(agent.total_earned).text} earned`
                                    : 'Earnings not recorded'}
                                </div>
                                <div className="text-caption text-[var(--appearance-text-muted)]">
                                  {payoutVerdict?.pendingEarningsReported
                                    ? `${payoutVerdict.pendingEarningsLabel} owed, not yet paid`
                                    : 'Owed total not recorded'}
                                </div>
                                <div className="text-caption text-[var(--appearance-text-muted)] font-mono">{agent.contact_phone} · Till: {agent.mpesa_till_or_paybill}</div>
                              </div>
                              <div className="flex items-center gap-2">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  aria-expanded={isExpanded}
                                  onClick={() => setExpandedAgentId(isExpanded ? null : agent.id)}
                                >
                                  {isExpanded ? ('Hide Details') : ('View Details')}
                                </Button>
                              </div>
                            </div>
                          </div>

                          {/* Expanded Details Body */}
                          {isExpanded && (
                            <div className="r4m-admin-agent-card__details min-w-0 max-w-full border-t border-[var(--appearance-border)] bg-[var(--appearance-surface-muted)]/60 p-4 sm:p-5 space-y-4 fade-in text-caption text-[var(--appearance-text-muted)]">
                              <div className="grid min-w-0 grid-cols-1 gap-6 md:grid-cols-3">
                                {/* Column 1: Verification / Details */}
                                <div className="min-w-0 space-y-2 break-words">
                                  <span className="text-caption font-extrabold text-[var(--appearance-text-muted)] uppercase tracking-wider block">Agent Contact Details</span>
                                  <p className="break-words"><b>Business Name:</b> {agent.business_name}</p>
                                  <p className="break-all"><b>Contact Phone:</b> {agent.contact_phone}</p>
                                  <p className="break-all"><b>Contact Email:</b> {agent.contact_email || 'Not Provided'}</p>
                                  {/* PROGRAMME 1 / WS5 — the same rule as the row
                                      header above: a figure this server build did
                                      not report is stated as unrecorded, never as
                                      a zero. `completed_payouts_count` is NULL for
                                      a caller that did not supply it, so it is read
                                      through the same read-out module as every
                                      other count in the console. */}
                                  <p className="pt-1">
                                    <b>Total Earned:</b>{' '}
                                    <span className="text-[var(--appearance-success)] font-extrabold">
                                      {isReported(agent.total_earned)
                                        ? formatKesAmount(agent.total_earned).text
                                        : 'Not recorded'}
                                    </span>
                                    {' '}<span className="text-[var(--appearance-text-muted)]">
                                      {isReported(agent.completed_payouts_count)
                                        ? `(${formatMetricCount(agent.completed_payouts_count).text} completed handovers)`
                                        : '(completed handovers not recorded)'}
                                    </span>
                                  </p>
                                </div>

                                {/* Column 2: Location and Map */}
                                <div className="min-w-0 space-y-2 break-words">
                                  <span className="text-caption font-extrabold text-[var(--appearance-text-muted)] uppercase tracking-wider block">Physical Coordinates</span>
                                  <p className="break-words"><b>Full Address:</b> {agent.location_address}</p>
                                  {hasCoordinates ? (
                                    <>
                                      <p><b>Latitude:</b> {parseFloat(agent.latitude).toFixed(6)}</p>
                                      <p><b>Longitude:</b> {parseFloat(agent.longitude).toFixed(6)}</p>
                                      <a 
                                        href={`https://www.google.com/maps/search/?api=1&query=${agent.latitude},${agent.longitude}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="max-w-full break-words text-[var(--appearance-primary)] hover:underline font-bold inline-flex flex-wrap items-center gap-1"
                                      >
                                        <span>View on Google Maps</span>
                                      </a>
                                    </>
                                  ) : (
                                    <div className="min-w-0 space-y-2 break-words">
                                      <p className="text-[var(--appearance-danger)] font-bold">GPS coordinates unavailable — this agent cannot receive GPS-matched items until fixed</p>
                                      {locationFormAgentId === agent.id ? (
                                        <div className="flex flex-wrap items-end gap-2 p-2 bg-[var(--appearance-surface)] border border-[var(--appearance-border)] rounded-xl">
                                          <div>
                                            <label htmlFor={`agent-lat-${agent.id}`} className="text-caption font-bold text-[var(--appearance-text-muted)] block">Latitude</label>
                                            <input
                                              id={`agent-lat-${agent.id}`}
                                              type="text"
                                              value={locationFormLat}
                                              onChange={(e) => setLocationFormLat(e.target.value)}
                                              placeholder="-1.286389"
                                              className="w-28 border border-[var(--appearance-border)] rounded-lg px-2 py-1 text-caption font-mono"
                                            />
                                          </div>
                                          <div>
                                            <label htmlFor={`agent-lon-${agent.id}`} className="text-caption font-bold text-[var(--appearance-text-muted)] block">Longitude</label>
                                            <input
                                              id={`agent-lon-${agent.id}`}
                                              type="text"
                                              value={locationFormLon}
                                              onChange={(e) => setLocationFormLon(e.target.value)}
                                              placeholder="36.817223"
                                              className="w-28 border border-[var(--appearance-border)] rounded-lg px-2 py-1 text-caption font-mono"
                                            />
                                          </div>
                                          <Button variant="primary" size="sm" disabled={adminActionProcessing} onClick={() => handleSetAgentLocation(agent.id)}>Save</Button>
                                          <Button variant="secondary" size="sm" onClick={() => setLocationFormAgentId(null)}>Cancel</Button>
                                          <a
                                            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(agent.location_address)}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-[var(--appearance-primary)] hover:underline text-caption font-bold"
                                          >
                                            Look up on Google Maps
                                          </a>
                                        </div>
                                      ) : (
                                        <Button variant="outline" size="sm" onClick={() => { setLocationFormAgentId(agent.id); setLocationFormLat(''); setLocationFormLon(''); }}>Set Coordinates Manually</Button>
                                      )}
                                    </div>
                                  )}
                                  {/* STAGE 3B-6A — SERVICE GEOGRAPHY.
                                      The county + sub-county this hub may receive
                                      items for. Shown always, corrected here, and
                                      never confused with the coordinate pair
                                      above: a hub can be at the right place and
                                      still serve the wrong area. */}
                                  <div className="border-t border-[var(--appearance-border)] pt-2 space-y-1">
                                    <span className="text-caption font-extrabold text-[var(--appearance-text-muted)] uppercase tracking-wider block">Service Geography</span>
                                    <p>
                                      <b>County / Sub-county:</b>{' '}
                                      {describeGeographyLabel(agent.county, agent.administrative_unit_id) || (
                                        <span className="text-[var(--appearance-danger)] font-bold">
                                          Not recorded — this hub cannot be matched to an item by county
                                        </span>
                                      )}
                                    </p>
                                    {geoFormAgentId === agent.id ? (
                                      <div className="space-y-2 p-2 bg-[var(--appearance-surface)] border border-[var(--appearance-border)] rounded-xl">
                                        <div className="flex flex-wrap items-end gap-2">
                                          <div>
                                            <label htmlFor={`agent-geo-county-${agent.id}`} className="text-caption font-bold text-[var(--appearance-text-muted)] block">County</label>
                                            <select
                                              id={`agent-geo-county-${agent.id}`}
                                              value={geoFormCounty}
                                              onChange={(e) => {
                                                // The sub-county belongs to a county, so a
                                                // county change MUST clear it — otherwise the
                                                // form would submit a unit from the old county
                                                // and the server would (correctly) refuse it.
                                                setGeoFormCounty(e.target.value);
                                                setGeoFormUnitId('');
                                                setGeoFormError('');
                                              }}
                                              className="max-w-full border border-[var(--appearance-border)] rounded-lg px-2 py-1 text-caption"
                                            >
                                              <option value="">-- Select County --</option>
                                              {countiesByUxGroup().map((group) => (
                                                <optgroup key={group.group} label={group.group}>
                                                  {group.counties.map((c) => (
                                                    <option key={c.code} value={c.name}>{c.name}</option>
                                                  ))}
                                                </optgroup>
                                              ))}
                                            </select>
                                          </div>
                                          <div>
                                            <label htmlFor={`agent-geo-unit-${agent.id}`} className="text-caption font-bold text-[var(--appearance-text-muted)] block">Sub-county</label>
                                            <select
                                              id={`agent-geo-unit-${agent.id}`}
                                              value={geoFormUnitId}
                                              disabled={!geoFormCounty}
                                              onChange={(e) => {
                                                setGeoFormUnitId(e.target.value);
                                                setGeoFormError('');
                                              }}
                                              className="max-w-full border border-[var(--appearance-border)] rounded-lg px-2 py-1 text-caption"
                                            >
                                              <option value="">-- Select Sub-county --</option>
                                              {administrativeUnitsForCounty(geoFormCounty).map((unit) => (
                                                <option key={unit.id} value={unit.id}>{unit.name}</option>
                                              ))}
                                            </select>
                                          </div>
                                        </div>
                                        <div>
                                          <label htmlFor={`agent-geo-reason-${agent.id}`} className="text-caption font-bold text-[var(--appearance-text-muted)] block">Reason for the correction</label>
                                          <textarea
                                            id={`agent-geo-reason-${agent.id}`}
                                            rows={2}
                                            value={geoFormReason}
                                            onChange={(e) => {
                                              setGeoFormReason(e.target.value);
                                              setGeoFormError('');
                                            }}
                                            placeholder="e.g. Hub operator confirmed the shop serves Kibra, not Langata."
                                            className="w-full border border-[var(--appearance-border)] rounded-lg px-2 py-1 text-caption"
                                          />
                                          <p className="text-caption text-[var(--appearance-text-muted)]">
                                            Required, and stored in the audit trail. Do not include phone numbers, email addresses or ID numbers.
                                          </p>
                                        </div>
                                        {geoFormError && (
                                          <p role="alert" className="text-caption text-status-danger font-bold">{geoFormError}</p>
                                        )}
                                        <div className="flex flex-wrap gap-2">
                                          <Button variant="primary" size="sm" disabled={adminActionProcessing} onClick={() => handleCorrectAgentGeography(agent.id)}>Save Service Geography</Button>
                                          <Button variant="secondary" size="sm" disabled={adminActionProcessing} onClick={closeAgentGeographyForm}>Cancel</Button>
                                        </div>
                                      </div>
                                    ) : (
                                      <Button variant="outline" size="sm" onClick={() => openAgentGeographyForm(agent)}>Correct Service Geography</Button>
                                    )}
                                  </div>
                                  {/* STAGE 3B-6B — WHAT THIS HUB IS HOLDING.
                                      Items assigned to a hub that cannot act are
                                      stranded: the finder waits for a drop-off
                                      that will never be accepted. The panel shows
                                      what the server reports and offers the one
                                      explicit, audited release action — never a
                                      silent side effect of suspending. */}
                                  <div className="border-t border-[var(--appearance-border)] pt-2 space-y-1">
                                    <span className="text-caption font-extrabold text-[var(--appearance-text-muted)] uppercase tracking-wider block">Items Held By This Hub</span>
                                    {strandedAgentId === agent.id ? (
                                      strandedLoading && !strandedData ? (
                                        <p className="text-caption">Checking the items this hub is holding…</p>
                                      ) : strandedData ? (
                                        <div className="min-w-0 space-y-2 break-words">
                                          <p className="font-bold">{strandedData.headline}</p>
                                          {(strandedData.stranded?.releasable?.length ?? 0) > 0 && (
                                            <>
                                              <p className="text-caption text-[var(--appearance-text-muted)]">
                                                These can be returned to the assignment queue. Nothing is released until you confirm below.
                                              </p>
                                              <ul className="space-y-0.5">
                                                {strandedData.stranded.releasable.map((entry: any) => (
                                                  <li key={entry.item_id} className="font-mono text-caption">
                                                    {entry.item_id} · {entry.status} · {entry.county || 'county not recorded'}
                                                  </li>
                                                ))}
                                              </ul>
                                            </>
                                          )}
                                          {(strandedData.stranded?.held_at_hub?.length ?? 0) > 0 && (
                                            <p className="text-caption text-[var(--appearance-danger)] font-bold">
                                              {strandedData.stranded.held_at_hub.length} item(s) were already received by this hub. They are NOT released here — their custody must be resolved separately.
                                            </p>
                                          )}
                                          {(strandedData.stranded?.other?.length ?? 0) > 0 && (
                                            <p className="text-caption text-[var(--appearance-text-muted)]">
                                              {strandedData.stranded.other.length} further item(s) are claimed, expired or frozen and are not affected by this hub’s status.
                                            </p>
                                          )}
                                          {(strandedData.stranded?.releasable?.length ?? 0) > 0 && (
                                            <div className="space-y-1">
                                              <label htmlFor={`agent-stranded-reason-${agent.id}`} className="text-caption font-bold text-[var(--appearance-text-muted)] block">Reason for releasing these items</label>
                                              <textarea
                                                id={`agent-stranded-reason-${agent.id}`}
                                                rows={2}
                                                value={strandedReason}
                                                onChange={(e) => {
                                                  setStrandedReason(e.target.value);
                                                  setStrandedError('');
                                                }}
                                                placeholder="e.g. Hub suspended for a verification failure; items returned to the queue for reassignment."
                                                className="w-full border border-[var(--appearance-border)] rounded-lg px-2 py-1 text-caption"
                                              />
                                              <p className="text-caption text-[var(--appearance-text-muted)]">
                                                Required. Recorded against every released item. Do not include phone numbers, email addresses or ID numbers.
                                              </p>
                                            </div>
                                          )}
                                          {strandedError && (
                                            <p role="alert" className="text-caption text-status-danger font-bold">{strandedError}</p>
                                          )}
                                          <div className="flex flex-wrap gap-2">
                                            {(strandedData.stranded?.releasable?.length ?? 0) > 0 && (
                                              <Button variant="danger" size="sm" disabled={strandedLoading} onClick={() => handleReleaseStrandedItems(agent.id)}>
                                                Release {strandedData.stranded.releasable.length} Item(s)
                                              </Button>
                                            )}
                                            <Button variant="secondary" size="sm" disabled={strandedLoading} onClick={() => fetchStrandedItems(agent.id)}>Refresh</Button>
                                            <Button variant="secondary" size="sm" disabled={strandedLoading} onClick={closeStrandedPanel}>Close</Button>
                                          </div>
                                        </div>
                                      ) : (
                                        <p role="alert" className="text-caption text-status-danger font-bold">{strandedError || 'The items held by this hub could not be read.'}</p>
                                      )
                                    ) : (
                                      <Button variant="outline" size="sm" onClick={() => fetchStrandedItems(agent.id)}>Check Items Held By This Hub</Button>
                                    )}
                                  </div>
                                  <p><b>Date Registered:</b> {new Date(agent.created_at).toLocaleDateString()} {new Date(agent.created_at).toLocaleTimeString()}</p>
                                </div>

                                {/* Column 3: Performance, Finance & Warnings */}
                                <div className="min-w-0 space-y-2 break-words">
                                  <span className="text-caption font-extrabold text-[var(--appearance-text-muted)] uppercase tracking-wider block">Financials, Rating & Warnings</span>
                                  <p><b>Payout Method:</b> {agent.payout_method_type || 'Till Number'}</p>
                                  <p><b>M-Pesa Target:</b> {agent.mpesa_till_or_paybill}</p>
                                  <p><b>Refundable Security Deposit:</b> KES {parseFloat(agent.refundable_deposit || '0').toLocaleString()}</p>
                                  <p className="flex items-center gap-1.5">
                                    <b>Rating Score:</b> 
                                    <span className="bg-[var(--appearance-surface-muted)] text-[var(--appearance-warning)] font-extrabold px-2 py-0.5 rounded border border-[var(--appearance-warning)] flex items-center gap-0.5">
                                      {parseFloat(agent.rating || '5.0').toFixed(1)}
                                    </span>
                                    <span>({agent.rating_count || 0} reviews)</span>
                                  </p>
                                  <div className="bg-[var(--appearance-surface-muted)] border border-[var(--appearance-danger)] p-2 rounded-xl space-y-1 mt-1">
                                    <p className="font-bold text-[var(--appearance-danger)] text-caption">Warnings: {agent.warning_count || 0}</p>
                                    {agent.last_warning_reason && (
                                      <p className="text-caption text-[var(--appearance-danger)] italic">"Last: {agent.last_warning_reason}"</p>
                                    )}
                                  </div>
                                </div>
                              </div>

                              {/* Shop Front & ID Photos Viewer.
                                  These two artefacts are sensitive vetting
                                  evidence and are no longer part of the bulk
                                  dashboard payload — they are fetched on demand
                                  for this agent only, when the row is expanded
                                  (GET /api/admin/agents/:id/documents). */}
                              {agentDocsLoading === agent.id ? (
                                <div className="border-t border-[var(--appearance-border)] pt-3 space-y-2">
                                  <span className="text-caption font-extrabold text-[var(--appearance-text-muted)] uppercase tracking-wider block">Agent Verification Photographs</span>
                                  <p className="text-caption text-[var(--appearance-text-muted)] flex items-center gap-1.5" aria-busy="true">
                                    <Loader2 className="animate-spin" size={ICON_SIZE.metadata} aria-hidden="true" /> Loading verification photographs…
                                  </p>
                                </div>
                              ) : agentDocs && agentDocs.id === agent.id ? (
                                (agentDocs.shop_photo_url || agentDocs.id_document_photo_url) ? (
                                  <div className="border-t border-[var(--appearance-border)] pt-3 space-y-2">
                                    <span className="text-caption font-extrabold text-[var(--appearance-text-muted)] uppercase tracking-wider block">Agent Verification Photographs</span>
                                    <div className="flex flex-wrap gap-4">
                                      {agentDocs.shop_photo_url && (
                                        <div
                                          onClick={() => setLightboxImage(agentDocs.shop_photo_url)}
                                          className="cursor-pointer space-y-1 group"
                                          role="button"
                                          tabIndex={0}
                                          aria-label="View shop / business location photo full-size"
                                          onKeyDown={(e) => {
                                            if (e.key === 'Enter' || e.key === ' ') {
                                              e.preventDefault();
                                              setLightboxImage(agentDocs.shop_photo_url);
                                            }
                                          }}
                                        >
                                          <p className="text-caption font-bold text-[var(--appearance-text-primary)]">Shop / Business Location Front</p>
                                          <div className="w-32 h-24 rounded-xl border border-[var(--appearance-border)] overflow-hidden bg-[var(--appearance-surface-muted)] relative">
                                            <img src={agentDocs.shop_photo_url} alt="Shop Front" loading="lazy" decoding="async" className="w-full h-full object-cover group-hover:scale-105 transition" />
                                          </div>
                                        </div>
                                      )}
                                      {agentDocs.id_document_photo_url && (
                                        <div
                                          onClick={() => setLightboxImage(agentDocs.id_document_photo_url)}
                                          className="cursor-pointer space-y-1 group"
                                          role="button"
                                          tabIndex={0}
                                          aria-label="View national ID document photo full-size"
                                          onKeyDown={(e) => {
                                            if (e.key === 'Enter' || e.key === ' ') {
                                              e.preventDefault();
                                              setLightboxImage(agentDocs.id_document_photo_url);
                                            }
                                          }}
                                        >
                                          <p className="text-caption font-bold text-[var(--appearance-text-primary)]">National ID Document Photo</p>
                                          <div className="w-32 h-24 rounded-xl border border-[var(--appearance-border)] overflow-hidden bg-[var(--appearance-surface-muted)] relative">
                                            <img src={agentDocs.id_document_photo_url} alt="ID Document" loading="lazy" decoding="async" className="w-full h-full object-cover group-hover:scale-105 transition" />
                                          </div>
                                        </div>
                                      )}
                                    </div>
                                    <p className="text-caption text-[var(--appearance-warning)] pt-1">{[!agentDocs.has_shop_photo ? 'Business-front photograph missing' : null, !agentDocs.has_id_document ? 'National ID photograph missing' : null].filter(Boolean).join(' · ')}</p>
                                  </div>
                                ) : (
                                  <div className="border-t border-[var(--appearance-border)] pt-3">
                                    <span className="text-caption font-extrabold text-[var(--appearance-text-muted)] uppercase tracking-wider block">Agent Verification Photographs</span>
                                    <p className="text-caption text-[var(--appearance-text-muted)] pt-1">{!agentDocs.has_shop_photo && !agentDocs.has_id_document ? 'Neither required photograph is on file.' : [!agentDocs.has_shop_photo ? 'Business-front photograph missing' : null, !agentDocs.has_id_document ? 'National ID photograph missing' : null].filter(Boolean).join(' · ') || 'Documents are on file but could not be loaded for preview.'}</p>
                                  </div>
                                )
                              ) : agentDocsError && expandedAgentId === agent.id ? (
                                <div className="border-t border-[var(--appearance-border)] pt-3">
                                  <span className="text-caption font-extrabold text-[var(--appearance-text-muted)] uppercase tracking-wider block">Agent Verification Photographs</span>
                                  <p className="text-caption text-status-danger pt-1">{agentDocsError}</p>
                                </div>
                              ) : null}

                              {/* Actions on this Agent */}
                              <div className="r4m-admin-agent-card__actions border-t border-[var(--appearance-border)] pt-4 flex flex-wrap justify-end gap-2">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  disabled={adminActionProcessing}
                                  onClick={() => openAgentWarnDialog(agent.id)}
                                >
                                  Issue Warning
                                </Button>
                                {agent.status === 'pending' && (
                                  <Button
                                    variant="primary"
                                    size="sm"
                                    disabled={adminActionProcessing}
                                    onClick={() => handleApproveAgent(agent.id)}
                                  >
                                    {t.approveBtn}
                                  </Button>
                                )}

                                {agent.status === 'active' && (
                                  <Button
                                    variant="danger"
                                    size="sm"
                                    disabled={adminActionProcessing}
                                    onClick={() => handleSuspendAgent(agent.id)}
                                  >
                                    Suspend Agent
                                  </Button>
                                )}

                                {agent.status === 'suspended' && (
                                  <Button
                                    variant="secondary"
                                    size="sm"
                                    disabled={adminActionProcessing}
                                    onClick={() => handleApproveAgent(agent.id)}
                                  >
                                    Re-Activate Agent
                                  </Button>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                      </section>
                    )}
                  </div>
                );
              })()}
            </div>
          )}

          {/* TAB CONTENT: ALL FOUND ITEMS REAL-TIME DIRECTORY */}
          {activeTab === 'found_items' && (
            <div className="r4m-admin-page r4m-admin-page--found_items space-y-6">
              <AdminSnapshotFreshness section="Found Items" loadedAt={dashboardLoadedAt} loading={dashboardLoading} stale={dashboardStale} />
              {/* STEP 9 (GROUP H - item 8) — the drawn KPI strip: ITEMS IN
                  OPERATIONS / AT AGENT STATION / FLAGGED / LEGAL HOLD, counted from
                  the rows this dashboard read returned. The four pressable metric
                  tiles this replaces were archive shortcuts; the drawn board
                  carries that choice in the `Record view` select of the filter card,
                  so nothing became unreachable. The tiles are not controls. */}
              <AdminKpiStrip
                label={'Found items summary'}
                items={foundItemQueueTiles(summarizeFoundItems(dashboardData.items))}
              />
              {/* Filters Panel */}
              {/* STEP 9 (GROUP H - item 8) — the drawn card: a search field, the
                  five chips and the discrete selects. The three filters that
                  already existed keep their visible labels and their ids (a label
                  demoted to sr-only was a regression this console has already fixed
                  once), and the chips are the drawn extra - each one is a state
                  these rows carry, so no chip can empty the table by selecting a
                  queue this board does not show. `Export CSV` is absent because
                  there is no export endpoint, and its slot carries `Clear filters` -
                  the one control this card actually has. */}
              <div className="r4m-admin-filter-bar">
                <Input
                  label="Search Items"
                  id="item-search"
                  type="text"
                  value={itemSearch}
                  onChange={(e) => setItemSearch(e.target.value)}
                  placeholder="Search by Code, OCR info, Location, Phone..."
                />

                <div className="r4m-admin-chip-row">
                  {FOUND_ITEMS_QUICK_FILTERS.map((chip) => (
                    <button
                      key={chip.key}
                      type="button"
                      className="r4m-admin-chip"
                      aria-pressed={itemQuickFilter === chip.key}
                      onClick={() => setItemQuickFilter(chip.key)}
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <Select
                    label="Status"
                    id="item-status-filter"
                    value={itemStatusFilter}
                    onChange={(e) => setItemStatusFilter(e.target.value)}
                  >
                    <option value="all">All Statuses</option>
                    <option value="awaiting_dropoff">Awaiting Drop-off</option>
                    <option value="at_agent">At Agent Station</option>
                    <option value="claimed">Claimed & Handed Over</option>
                    <option value="expired">Expired</option>
                    <option value="suspected_stolen">Suspected Stolen</option>
                    <option value="legal_hold">Legal Hold</option>
                  </Select>

                  {/* Review Flag */}
                  <Select
                    label="Review Flag"
                    id="item-flag-filter"
                    value={itemFlagFilter}
                    onChange={(e) => setItemFlagFilter(e.target.value)}
                  >
                    <option value="all">All Items</option>
                    <option value="flagged">Flagged for Review</option>
                    <option value="normal">Normal</option>
                  </Select>

                  {/* Reversible archive filter */}
                  <Select
                    label="Record view"
                    id="item-archive-filter"
                    value={itemArchiveFilter}
                    onChange={(e) => setItemArchiveFilter(e.target.value as 'active' | 'archived' | 'withdrawn' | 'all')}
                  >
                    <option value="active">Active workspace</option><option value="archived">Archived records</option><option value="withdrawn">Withdrawn listings</option><option value="all">All records</option>
                  </Select>

                  {/* Quick Categories */}
                  <Select
                    label="Quick Categories"
                    id="item-quick-category-filter"
                    value={itemCategoryFilter}
                    onChange={(event) => setItemCategoryFilter(event.target.value)}
                  >
                    <option value="all">All Categories</option>
                    {categories.map((cat: any) => (
                      <option key={cat.id} value={cat.id}>{cat.name_en}</option>
                    ))}
                  </Select>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-caption text-[var(--appearance-text-muted)]">
                    {'Filtering runs over the items this dashboard read already loaded — it issues no request, and it does not change which items exist.'}
                  </span>
                  {foundItemHasActiveFilters({
                    search: itemSearch,
                    quick: itemQuickFilter,
                    status: itemStatusFilter,
                    flag: itemFlagFilter,
                    archive: itemArchiveFilter,
                    category: itemCategoryFilter,
                  }) && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setItemSearch('');
                        setItemStatusFilter('all');
                        setItemFlagFilter('all');
                        setItemArchiveFilter('active');
                        setItemCategoryFilter('all');
                        setItemQuickFilter('all');
                      }}
                    >
                      {'Clear filters'}
                    </Button>
                  )}
                </div>
              </div>

              {/* Items Render Grid */}
              {(() => {
                const filteredItems = dashboardData.items.filter((item: any) => {
                  const query = itemSearch.toLowerCase().trim();
                  const matchesSearch = !query ||
                    (item.id && item.id.toLowerCase().includes(query)) ||
                    (item.item_name && item.item_name.toLowerCase().includes(query)) ||
                    (item.reported_document_type && item.reported_document_type.toLowerCase().includes(query)) ||
                    (item.verified_name && item.verified_name.toLowerCase().includes(query)) ||
                    (item.location_description && item.location_description.toLowerCase().includes(query)) ||
                    (item.finder_phone && item.finder_phone.toLowerCase().includes(query)) ||
                    (item.description && item.description.toLowerCase().includes(query));

                  const matchesStatus = itemStatusFilter === 'all' || item.status === itemStatusFilter;
                  const effectiveCategoryId = item.verified_category_id || item.finder_selected_category_id || item.suggested_category_id || item.category_id;
                  const matchesCategory = itemCategoryFilter === 'all' || effectiveCategoryId === itemCategoryFilter;
                  const matchesArchive = itemArchiveFilter === 'all' || (itemArchiveFilter === 'archived' ? Boolean(item.archived_at) : itemArchiveFilter === 'withdrawn' ? Boolean(item.withdrawn_at) && !item.archived_at : !item.archived_at && !item.withdrawn_at);
                  const matchesFlag = itemFlagFilter === 'all' || 
                    (itemFlagFilter === 'flagged' && item.flaggedForReview) ||
                    (itemFlagFilter === 'normal' && !item.flaggedForReview);
                  // STEP 9 — the drawn chip row. One row state per chip, read by the
                  // same pure predicate the board's own test asserts.
                  const matchesQuick = foundItemMatchesQuick(item, itemQuickFilter);

                  return matchesSearch && matchesStatus && matchesCategory && matchesFlag && matchesArchive && matchesQuick;
                });

                // ACCESSIBLE RESULT-COUNT ANNOUNCEMENT — derived from the SAME
                // `filteredItems` the grid renders, so the announced count is
                // always the currently displayed filtered set, never an
                // unfiltered backend total. It is the first child of both
                // return branches, so the live region stays mounted while only
                // its text changes (`aria-atomic` re-reads the full sentence).
                const totalItems = dashboardData.items.length;
                const resultAnnouncement = (
                  <p
                    className="text-caption text-[var(--appearance-text-muted)]"
                    role="status"
                    aria-live="polite"
                    aria-atomic="true"
                  >
                    {totalItems === 0
                      ? 'No found items available'
                      : filteredItems.length === 0
                        ? 'No items match your current search and filters'
                        : `Showing ${filteredItems.length} of ${totalItems} found items`}
                  </p>
                );

                if (filteredItems.length === 0) {
                  return (
                    <>
                      {resultAnnouncement}
                      <EmptyState
                        icon={Package}
                        title={'No found items match your filters'}
                        description={'Adjust the search, status, category or review-flag filters to see recovered items.'}
                      />
                    </>
                  );
                }

                // STEP 9 (GROUP H - item 8) — the drawn board, computed from the rows
                // this IIFE already filtered. Page slicing, the first-item default and
                // the two id lookups are pure: nothing here requests anything.
                const page = paginateFoundItems(filteredItems, itemPage);
                // `undefined` = nobody chose yet -> the first item these filters
                // return (the drawing's own filled opening state). A choice the
                // filters no longer show falls back to that first item, so the panel
                // never describes a row that is not in the table beside it.
                const firstItemId = ((filteredItems[0] as any)?.id as string | undefined) ?? null;
                const chosenId =
                  selectedItemId && filteredItems.some((item: any) => item.id === selectedItemId)
                    ? selectedItemId
                    : null;
                const selectedId = selectedItemId === null ? null : chosenId ?? firstItemId;
                const selectedItem =
                  filteredItems.find((item: any) => item.id === selectedId) ?? null;
                const detailsItem =
                  dashboardData.items.find((item: any) => item.id === expandedItemId) ?? null;
                const selectedItemRecord = (selectedItem ?? {}) as any;
                const selectedBusy = selectedItem
                  ? isActionInFlight(consoleActions.inFlight, `found-item-archive:${selectedItemRecord.id}`) ||
                    isActionInFlight(consoleActions.inFlight, `found-item-restore:${selectedItemRecord.id}`) ||
                    isActionInFlight(consoleActions.inFlight, `found-listing-withdraw:${selectedItemRecord.id}`) ||
                    isActionInFlight(consoleActions.inFlight, itemReviewActionKey(selectedItemRecord.id, 'flag-stolen')) ||
                    isActionInFlight(consoleActions.inFlight, itemReviewActionKey(selectedItemRecord.id, 'legal-hold')) ||
                    isActionInFlight(consoleActions.inFlight, itemReviewActionKey(selectedItemRecord.id, 'clear-hold'))
                  : false;
                const categoryNameById: Record<string, string> = {};
                for (const category of categories) {
                  if (category && typeof category.id === 'string' && typeof category.name_en === 'string') {
                    categoryNameById[category.id] = category.name_en;
                  }
                }
                const agentNameById: Record<string, string> = {};
                for (const agent of dashboardData.agents) {
                  if (agent && typeof agent.id === 'string' && typeof agent.business_name === 'string') {
                    agentNameById[agent.id] = agent.business_name;
                  }
                }

                return (
                  <>
                    {resultAnnouncement}
                    <div className="r4m-admin-case-board">
                      <FoundItemsTable
                        rows={page.rows}
                        regionLabel={'Found items in this workspace'}
                        selectedId={selectedId}
                        categoryNameById={categoryNameById}
                        agentNameById={agentNameById}
                        onSelect={(row) => {
                          const rowId = (row as any)?.id;
                          if (typeof rowId === 'string' && rowId) {
                            setSelectedItemId(rowId);
                            // The full record below the board belongs to one item:
                            // moving the selection must not leave it describing a
                            // different one than the panel above it.
                            setExpandedItemId((current) =>
                              current !== null && current !== rowId ? null : current,
                            );
                          }
                        }}
                        footer={
                          <div className="flex w-full flex-wrap items-center justify-between gap-2">
                            <span>{foundItemsRowWindowText(page)}</span>
                            <span className="flex flex-wrap items-center gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                disabled={page.page <= 1}
                                aria-label={'Show the previous page of found items'}
                                onClick={() => setItemPage(page.page - 1)}
                              >
                                {'Previous'}
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                disabled={page.page >= page.pageCount}
                                aria-label={'Show the next page of found items'}
                                onClick={() => setItemPage(page.page + 1)}
                              >
                                {'Next'}
                              </Button>
                            </span>
                          </div>
                        }
                        emptyMessage={'No loaded items match the current filters.'}
                      />

                      <AdminFoundItemsDetail
                        item={selectedItem}
                        busy={selectedBusy}
                        categoryNameById={categoryNameById}
                        agentNameById={agentNameById}
                        onClose={() => setSelectedItemId(null)}
                        onOpenDetails={() =>
                          setExpandedItemId(selectedItem ? (selectedItem as any).id : null)
                        }
                        onEdit={(itemId) => {
                          const target = dashboardData.items.find((item: any) => item.id === itemId);
                          if (!target) return;
                          startReview(target);
                          setActiveTab('review');
                        }}
                        onFlagStolen={(itemId) =>
                          promptItemReviewStatusChange(itemId, 'flag-stolen', 'Reason for flagging this item as suspected stolen (required, audit-logged):')
                        }
                        onLegalHold={(itemId) =>
                          promptItemReviewStatusChange(itemId, 'legal-hold', 'Reason for placing this item under legal hold (required, audit-logged):')
                        }
                        onClearHold={(itemId) =>
                          promptItemReviewStatusChange(itemId, 'clear-hold', 'Reason for clearing this hold (optional):')
                        }
                        onWithdraw={(itemId) =>
                          promptItemReviewStatusChange(itemId, 'withdraw', 'Remove found listing from public pages')
                        }
                        onArchive={(itemId) =>
                          promptItemReviewStatusChange(itemId, 'archive', 'Reason for archiving this found item from Admin operational views (required):')
                        }
                        onRestore={(itemId) =>
                          promptItemReviewStatusChange(itemId, 'restore', 'Reason for restoring this found item to Admin operational views (required):')
                        }
                      />
                    </div>

                    {/* The drawing's `View full details and photos` frame. The drawn
                        board's rows carry no expander, so an item's full record -
                        photographs, OCR and verified identity, finder information,
                        custody and every guarded control - opens in the card BELOW
                        the board instead of expanding inside a list. The markup is
                        the card that used to expand inline; it now renders the ONE
                        item the panel asked for. */}
                    {detailsItem !== null && (
                      <section className="min-w-0" aria-label={'Found item full record'}>
                  <ul className="r4m-admin-found-items-list grid grid-cols-1 gap-3">
                    {[detailsItem].map((item: any) => {

                      // Lookup agent
                      const agentObj = dashboardData.agents.find((a: any) => a.id === item.assigned_agent_id);
                      return (
                        <li key={item.id} className="r4m-admin-found-item-card bg-[var(--appearance-surface)] border border-[var(--appearance-border)] rounded-2xl p-4 sm:p-5 shadow-sm transition flex flex-col md:flex-row gap-4">
                          {/* Image Thumbnail with zoom trigger */}
                          <div 
                            onClick={() => setLightboxImage(item.photo_url)}
                            className="w-full md:w-36 h-36 rounded-2xl bg-[var(--appearance-surface-muted)] border border-[var(--appearance-border)] overflow-hidden shrink-0 flex items-center justify-center cursor-zoom-in relative group"
                            role="button"
                            tabIndex={0}
                            aria-label="View item photo full-size"
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                setLightboxImage(item.photo_url);
                              }
                            }}
                          >
                            <img
                              src={item.photo_url}
                              alt="Item Photograph"
                              className="w-full h-full object-contain group-hover:scale-105 transition duration-300"
                              referrerPolicy="no-referrer"
                            />
                            <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                              <span className="text-white text-caption font-black bg-black/70 px-2 py-1 rounded-md uppercase tracking-wider">Zoom View</span>
                            </div>
                          </div>

                          {/* Item Details Column */}
                          <div className="flex-1 flex flex-col justify-between space-y-3 min-w-0">
                            <div className="space-y-1.5">
                              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--appearance-border)] pb-2">
                                <div className="flex items-center gap-1.5">
                                  <Badge variant="code">CODE: {item.id}</Badge>
                                  {item.flaggedForReview && (
                                    <Badge variant="danger">Flagged</Badge>
                                  )}
                                </div>
                                <Badge
                                  variant={
                                    item.status === 'claimed' ? 'success'
                                      : item.status === 'at_agent' ? 'info'
                                        : item.status === 'awaiting_dropoff' ? 'warning'
                                          : item.status === 'suspected_stolen' || item.status === 'legal_hold' ? 'danger'
                                            : 'neutral'
                                  }
                                >
                                  {item.status === 'awaiting_dropoff' ? 'awaiting drop-off' : item.status === 'suspected_stolen' ? 'suspected stolen' : item.status === 'legal_hold' ? 'legal hold' : item.status}
                                </Badge>
                              </div>

                              <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-caption">
                                <div>
                                  <span className="text-caption text-[var(--appearance-text-muted)] block">Category</span>
                                  <span className="font-bold text-[var(--appearance-text-primary)]">
                                    {item.verified_category_id
                                      ? categories.find((c: any) => c.id === item.verified_category_id)?.name_en || item.verified_category_id
                                      : 'Awaiting Agent verification'}
                                    {item.finder_selected_category_id && (
                                      <span className="mt-1 block text-caption font-medium text-[var(--appearance-text-muted)]">
                                        Finder-selected category (unverified): {categories.find((c: any) => c.id === item.finder_selected_category_id)?.name_en || item.finder_selected_category_id}
                                      </span>
                                    )}
                                    {item.suggested_category_id && (
                                      <span className="mt-1 block text-caption font-medium text-[var(--appearance-text-muted)]">
                                        Photo category suggestion (unverified): {categories.find((c: any) => c.id === item.suggested_category_id)?.name_en || item.suggested_category_id}
                                        {item.category_suggestion_confidence !== null && item.category_suggestion_confidence !== undefined ? ` · Confidence ${Math.round(Number(item.category_suggestion_confidence) * 100)}%` : ''}
                                      </span>
                                    )}
                                  </span>
                                </div>
                                <div>
                                  <span className="text-caption text-[var(--appearance-text-muted)] block">Date Reported</span>
                                  <span className="font-medium text-[var(--appearance-text-primary)]">
                                    {new Date(item.created_at).toLocaleDateString()}
                                  </span>
                                </div>
                                
                                {/* OCR / Description Details */}
                                <div className="col-span-2 pt-1 border-t border-[var(--appearance-border)]">
                                  {item.is_description_only || item.isDescriptionOnly ? (
                                    <div>
                                      <span className="text-caption text-[var(--appearance-text-muted)] block">Description</span>
                                      <p className="text-[var(--appearance-text-secondary)] text-caption leading-normal italic font-medium">"{item.description}"</p>
                                    </div>
                                  ) : (
                                    <>
                                    {/* PI-1 / B3 — show the CURRENT operational identity, not just OCR.
                                        When an Agent corrected a field, the verified value is the
                                        operative name/number; the original OCR is retained below
                                        with an unambiguous label so the correction is visible and
                                        auditable, never silently overwritten. */}
                                    <div className="grid grid-cols-2 gap-2">
                                      <div>
                                        <span className="text-caption text-[var(--appearance-text-muted)] block">Document identifier</span>
                                        <span className="font-semibold text-[var(--appearance-text-primary)] break-words">
                                          {item.has_document_number_hash ? 'Stored securely for matching (HMAC only)' : 'Not provided'}
                                        </span>
                                      </div>
                                      <div>
                                        <span className="text-caption text-[var(--appearance-text-muted)] block">
                                          {item.verified_name ? 'Verified Name' : 'Extracted Name'}
                                        </span>
                                        <span className="font-sans font-extrabold text-[var(--appearance-text-primary)] uppercase line-clamp-1">
                                          {item.verified_name || 'Finder holder name is not retained'}
                                        </span>
                                      </div>
                                    </div>
                                    </>
                                  )}
                                </div>

                                {(item.item_name || item.reported_document_type || item.locked_total_fee != null) && (
                                  <div className="col-span-2 rounded-xl border border-[var(--appearance-border)] bg-[var(--appearance-surface-muted)] p-3">
                                    {item.item_name && <p className="text-body font-semibold text-[var(--appearance-text-primary)]">Finder item name: {item.item_name}</p>}
                                    {item.reported_document_type && <p className="mt-1 text-caption text-[var(--appearance-text-muted)]">Finder-reported document type (unverified): {item.reported_document_type}</p>}
                                    <p className="mt-1 text-caption text-[var(--appearance-text-muted)]">Locked recovery fee: {Number(item.locked_total_fee) > 0 ? `KES ${Number(item.locked_total_fee).toLocaleString()}` : item.status === 'at_agent' ? 'Not locked — item remains on hold before publication' : 'Not locked yet'}</p>
                                  </div>
                                )}
                                {item.item_attributes && Object.keys(item.item_attributes).length > 0 && (
                                  <div className="col-span-2 rounded-xl border border-[var(--appearance-border)] bg-[var(--appearance-surface-muted)] p-3">
                                    <p className="text-caption font-bold text-[var(--appearance-text-muted)]">Additional item details</p>
                                    <dl className="mt-2 grid grid-cols-1 gap-2 text-caption sm:grid-cols-2">
                                      {([
                                        ['Brand', item.item_attributes.brand],
                                        ['Model', item.item_attributes.model],
                                        ['Colour', item.item_attributes.colour],
                                        
                                        ['Institution', item.item_attributes.institution],
                                        ['Qualification', item.item_attributes.qualification],
                                        ['Year of issue', item.item_attributes.issueYear],
                                      ] as Array<[string, string | undefined]>).filter((entry) => typeof entry[1] === 'string' && entry[1].trim()).map(([label, value]) => (
                                        <div key={label}><dt className="text-[var(--appearance-text-muted)]">{label}</dt><dd className="break-words font-semibold text-[var(--appearance-text-primary)]">{value}</dd></div>
                                      ))}
                                    </dl>
                                  </div>
                                )}

                                {/* Matching Stats & Location details */}
                                <div className="col-span-2 pt-1 border-t border-[var(--appearance-border)] text-caption">
                                  <p className="text-[var(--appearance-text-muted)]">
                                    <b>Location:</b> {item.location_description}
                                  </p>
                                  {item.latitude && item.longitude && (
                                    <p className="text-[var(--appearance-text-muted)] font-mono text-caption mt-0.5">
                                      GPS: {parseFloat(item.latitude).toFixed(4)}, {parseFloat(item.longitude).toFixed(4)}
                                    </p>
                                  )}
                                </div>

                                {/* Finder phone and reputation */}
                                <div className="col-span-2 pt-1.5 border-t border-[var(--appearance-border)] bg-[var(--appearance-surface-muted)] p-2 rounded-xl text-caption">
                                  <p className="font-bold text-[var(--appearance-text-secondary)]">Finder Information:</p>
                                  <div className="flex justify-between mt-1 text-[var(--appearance-text-secondary)]">
                                    <span>Phone: <b>{item.finder_phone}</b></span>
                                    {item.reputation && (
                                      <span>Reputation: <b>{item.reputation.rejected_reports}/{item.reputation.total_reports} rejected</b></span>
                                    )}
                                  </div>
                                </div>

                                {/* Assigned Agent Hub details */}
                                <div className="col-span-2 pt-1.5 border-t border-[var(--appearance-border)] text-caption">
                                  <span className="text-caption text-[var(--appearance-text-muted)] block">Assigned Physical Agent Station</span>
                                  {agentObj ? (
                                    <div className="mt-0.5 flex justify-between items-center bg-[var(--appearance-surface-muted)] p-2 rounded-xl border border-[var(--appearance-border)]">
                                      <div>
                                        <p className="font-extrabold text-[var(--appearance-text-primary)]">{agentObj.business_name}</p>
                                        <p className="text-caption text-[var(--appearance-text-muted)] line-clamp-1">{agentObj.location_address}</p>
                                      </div>
                                      {item.agent_assignment_distance_km !== null && (
                                        <span className="bg-[var(--appearance-surface-muted)] text-[var(--appearance-text-secondary)] font-mono text-caption px-2 py-0.5 rounded-md font-bold shrink-0">
                                          {parseFloat(item.agent_assignment_distance_km).toFixed(1)} km
                                        </span>
                                      )}
                                    </div>
                                  ) : (
                                    <span className="text-[var(--appearance-danger)] font-bold block">No Assigned Agent (Error)</span>
                                  )}
                                </div>
                              </div>
                            </div>

                            {/* Admin item editing is available for every found report;
                                server-side state/verification/custody guards still decide
                                which fields may be changed. */}
                            <div className="pt-2 border-t border-[var(--appearance-border)] flex justify-end">
                              <Button
                                variant="primary"
                                size="sm"
                                onClick={() => {
                                  setActiveTab('review');
                                  startReview(item);
                                }}
                              >
                                {item.flaggedForReview ? 'Fix Details / Reassign Hub' : 'Edit Details'}
                              </Button>
                            </div>

                            <div className="pt-2 border-t border-[var(--appearance-border)] flex flex-wrap items-center justify-between gap-2">
                              {item.archived_at ? (
                                <>
                                  <Badge variant="neutral">Archived from Admin operations</Badge>
                                  <Button
                                    variant="secondary"
                                    size="sm"
                                    disabled={isActionInFlight(consoleActions.inFlight, `found-item-restore:${item.id}`)}
                                    onClick={() => promptItemReviewStatusChange(item.id, 'restore', 'Reason for restoring this found item to Admin operational views (required):')}
                                  >
                                    Restore
                                  </Button>
                                </>
                              ) : (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  disabled={Boolean(item.assigned_agent_id) || !['awaiting_dropoff', 'rejected'].includes(item.status) || isActionInFlight(consoleActions.inFlight, `found-item-archive:${item.id}`)}
                                  onClick={() => promptItemReviewStatusChange(item.id, 'archive', 'Reason for archiving this found item from Admin operational views (required):')}
                                >
                                  Archive from active workspace
                                </Button>
                              )}
                              {item.withdrawn_at ? (
                                <Badge variant="neutral">Removed from public listings</Badge>
                              ) : (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  disabled={item.status === 'claimed' || item.status === 'suspected_stolen' || item.status === 'legal_hold' || isActionInFlight(consoleActions.inFlight, `found-listing-withdraw:${item.id}`)}
                                  onClick={() => promptItemReviewStatusChange(item.id, 'withdraw', 'Remove found listing from public pages')}
                                >
                                  Withdraw public listing
                                </Button>
                              )}
                              <span className="text-caption text-[var(--appearance-text-muted)]">Report and custody history are retained.</span>
                            </div>

                            {/* Stolen-property state machine controls — the platform
                                never publishes an accusation; this only ever changes
                                claimability, and a reason is required and audit-logged
                                for every transition. */}
                            <div className="pt-2 border-t border-[var(--appearance-border)] flex flex-wrap justify-end gap-2">
                              {(item.status === 'suspected_stolen' || item.status === 'legal_hold') ? (
                                <Button
                                  variant="secondary"
                                  size="sm"
                                  disabled={isActionInFlight(consoleActions.inFlight, itemReviewActionKey(item.id, 'clear-hold'))}
                                  onClick={() => promptItemReviewStatusChange(item.id, 'clear-hold', 'Reason for clearing this hold (optional):')}
                                >
                                  Clear Hold
                                </Button>
                              ) : (
                                <>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    disabled={isActionInFlight(consoleActions.inFlight, itemReviewActionKey(item.id, 'flag-stolen'))}
                                    onClick={() => promptItemReviewStatusChange(item.id, 'flag-stolen', 'Reason for flagging this item as suspected stolen (required, audit-logged):')}
                                  >
                                    Flag Suspected Stolen
                                  </Button>
                                  <Button
                                    variant="danger"
                                    size="sm"
                                    disabled={isActionInFlight(consoleActions.inFlight, itemReviewActionKey(item.id, 'legal-hold'))}
                                    onClick={() => promptItemReviewStatusChange(item.id, 'legal-hold', 'Reason for placing this item under legal hold (required, audit-logged):')}
                                  >
                                    Place Legal Hold
                                  </Button>
                                </>
                              )}
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                      </section>
                    )}
                  </>
                );
              })()}
            </div>
          )}

          {/* TAB CONTENT: CLAIMS ADMINISTRATION (PHASE 6F) */}
          {/* Read-only. Mounting is what triggers the fetch, so entering the tab
              always shows current data (the same freshness guarantee the Agents
              tab gets from its activeTab effect) and leaving it aborts any
              in-flight request. */}
          {activeTab === 'claims' && (
            <div className="r4m-admin-page r4m-admin-page--claims">
            <ClaimsAdministration
              token={token}
              pendingSettlementClaimIds={pendingSettlementClaimIds}
              settlementQueueLoaded={settlementQueueLoaded}
              onOpenSettlement={openSettlementRow}
            />
            </div>
          )}

          {/* TAB CONTENT: LOST REPORTS (PHASE 11A) */}
          {/* Read-only operational visibility. Mounting is what triggers the
              fetch, so entering the tab always shows current data, and leaving
              it aborts any in-flight request. There is no admin action here:
              reports are visible, not editable. */}
          {activeTab === 'lost_reports' && (
            <div className="r4m-admin-page r4m-admin-page--lost_reports">
            <LostReportsAdministration token={token} />
            </div>
          )}

          {/* TAB CONTENT 3: OPEN DISPUTES CHECKOUT */}
          {activeTab === 'disputes' && (
            <div className="r4m-admin-page r4m-admin-page--disputes space-y-4">
              {/* STEP 6 — the drawn dispute board: KPI strip, filter card, the
                  six-column case table and the case panel beside it. The cases are
                  the ones this dashboard read already returned, so filtering and
                  paging are presentation over loaded rows and issue no request.
                  The decision block below is still THIS file's: it owns
                  handleResolveDispute (confirmation dialog, POST
                  /api/admin/disputes/resolve, refund-outcome warnings) and
                  fetchDisputeEvidence (one on-demand request per inspected case). */}
              <DisputesWorkspace
                disputes={dashboardData.disputes}
                refundsToReconcile={refundReconcileItems ? refundReconcileItems.length : null}
                regionLabel={'Ownership disputes'}
                renderCaseBody={(disputeCase) => {
                  // The DTO goes to `handleResolveDispute` unchanged; the claimants
                  // are the rows the model layer normalised ONCE, so the panel, the
                  // winner badge and the two Award buttons read exactly the fields
                  // the table and the panel facts read, and cannot disagree.
                  const dispute = disputeCase.dispute;
                  const claimants = disputeCase.claimants;
                  const caseId = disputeCase.id;
                  // Evidence is keyed by the case's own id, and a case the payload
                  // returned no usable id for cannot be asked for its evidence.
                  const evidenceState = caseId === '' ? undefined : disputeEvidence[caseId];
                  return (
                    <>
                      {claimants.length === 0 ? (
                        <p className="text-caption text-status-danger">
                          {'No claimant details were returned for this dispute, so it cannot be adjudicated from here.'}
                        </p>
                      ) : (
                        <div className="grid grid-cols-1 gap-4">
                          {claimants.map((claimant: any) => (
                            <DisputeClaimantPanel
                              key={claimant.role + ':' + claimant.claim_id}
                              claimant={claimant}
                              evidenceState={evidenceState}
                              roleLabel={disputeClaimantRoleLabel(claimant.role)}
                              isWinner={disputeCase.resolved && claimant.claim_id !== '' && claimant.claim_id === disputeCase.resolvedClaimId}
                              onViewPhoto={setLightboxImage}
                            />
                          ))}
                        </div>
                      )}

                      {/* Evidence is loaded on demand — one request per dispute the
                          administrator actually inspects, never for the whole list. */}
                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          loading={!!evidenceState?.loading}
                          disabled={caseId === ''}
                          title={caseId === ''
                            ? ('This case carries no id, so its evidence cannot be requested')
                            : undefined}
                          onClick={() => fetchDisputeEvidence(caseId)}
                        >
                          {'Load evidence'}
                        </Button>
                      </div>

                      {/* Resolution actions. Only offered on an OPEN dispute whose
                          claimant claim IDs actually came back from the API — a
                          resolved dispute is reported as resolved rather than
                          offering buttons that can only fail. This slice moved the
                          markup, not the guard: the confirmation dialog, the
                          endpoint and the refund-outcome warnings are unchanged. */}
                      {disputeCase.resolved ? (
                        <p className="text-caption text-[var(--appearance-text-muted)] border-t border-[var(--appearance-border)] pt-3">
                          {'Resolved'}
                          {disputeCase.resolvedAtMs !== null
                            ? ` ${new Date(disputeCase.resolvedAtMs).toLocaleString()}`
                            : ''}
                          {disputeCase.resolvedClaimId !== ''
                            ? ` — ${'awarded to claim'} ${disputeCase.resolvedClaimId}`
                            : ''}
                          {disputeCase.resolvedBy !== '' ? ` (${disputeCase.resolvedBy})` : ''}
                        </p>
                      ) : claimants.length === 0 ? (
                        <p className="text-caption text-status-danger border-t border-[var(--appearance-border)] pt-3">
                          {'Resolution is unavailable: the two claimant claim IDs were not returned for this dispute.'}
                        </p>
                      ) : (
                        <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-[var(--appearance-border)]">
                          {claimants.map((claimant: any) => (
                            <Button
                              key={'award:' + claimant.role}
                              variant={claimant.role === 'original' ? 'primary' : 'accent'}
                              size="sm"
                              disabled={adminActionProcessing || !claimant.claim_id}
                              title={!claimant.claim_id
                                ? ('No claim ID is available for this claimant')
                                : undefined}
                              onClick={() => handleResolveDispute(dispute, claimant)}
                            >
                              {`Award ${disputeClaimantRoleShort(claimant.role)}`}
                            </Button>
                          ))}
                        </div>
                      )}
                    </>
                  );
                }}
              />

              {/* REFUNDS REQUIRING RECONCILIATION (A1 unknown-outcome workflow).
                  STEP 6 keeps this card, with its guard and its fail-closed copy
                  intact, and moves it BELOW the case board: the drawing puts the
                  dispute cases first, and a reconciliation row is a `refunding`
                  CLAIM, not an ownership dispute, so it is not a row of the case
                  table. The strip's "Refunds to reconcile" tile above counts
                  exactly this queue and prints an em dash until this read
                  succeeds, so a blank queue is never reported as a checked one. */}
              <div className="bg-[var(--appearance-surface)] border border-status-warning-border rounded-2xl p-5 shadow-sm">
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div>
                    <h3 className="font-extrabold text-caption text-status-warning uppercase tracking-widest">Refunds Requiring Reconciliation</h3>
                    <p className="text-caption text-[var(--appearance-text-muted)] mt-1">
                      Claims locked in <span className="font-mono">refunding</span> — a real refund was attempted but the provider outcome is UNKNOWN (network/timeout). No automatic retry is ever issued. Verify the outcome with the payment provider (IntaSend) before choosing an action. Neither action sends money.
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    loading={refundReconcileLoading}
                    onClick={fetchRefundReconciliation}
                    className="shrink-0"
                  >
                    Refresh
                  </Button>
                </div>

                {refundReconcileError && (
                  <Banner kind="error">
                    {refundReconcileError}
                    {refundReconcileItems ? ' Previously loaded records remain visible; refresh to try again.' : ' The queue cannot be declared empty until the read succeeds.'}
                  </Banner>
                )}
                {refundReconcileLoading && !refundReconcileItems ? (
                  <p className="text-caption text-[var(--appearance-text-muted)] py-3" aria-busy="true">Loading&hellip;</p>
                ) : refundReconcileItems && refundReconcileItems.length === 0 && !refundReconcileError ? (
                  <p className="text-caption text-[var(--appearance-text-muted)] py-2">No refunds currently require reconciliation.</p>
                ) : refundReconcileItems && refundReconcileItems.length > 0 ? (
                  <div className="min-w-0 space-y-2 break-words">
                    {refundReconcileItems.map((item: any) => (
                      <div key={item.claimId} className="border border-[var(--appearance-border)] rounded-xl p-3 space-y-2">
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-caption">
                          <Badge variant="code">Claim: {item.claimId}</Badge>
                          <span className="text-[var(--appearance-text-muted)]">Item: {item.itemId || '\u2014'}</span>
                          <span className="text-[var(--appearance-text-muted)]">Recipient: {item.ownerPhone}</span>
                          <span className="text-[var(--appearance-text-muted)]">Amount: KES {item.refundAmount}</span>
                          <span className="text-[var(--appearance-text-muted)]">Waiting since: {item.waitingSince ? new Date(item.waitingSince).toLocaleString() : '\u2014'}</span>
                          <Badge variant="warning">Outcome UNKNOWN</Badge>
                        </div>
                        <div className="flex flex-wrap gap-2 pt-1">
                          <Button
                            variant="secondary"
                            size="sm"
                            disabled={refundReconcileProcessing === item.claimId}
                            onClick={() => handleRefundFinalize(item.claimId)}
                          >
                            Confirm refund EXECUTED
                          </Button>
                          <Button
                            variant="danger"
                            size="sm"
                            disabled={refundReconcileProcessing === item.claimId}
                            onClick={() => handleRefundRevert(item.claimId)}
                          >
                            Confirm refund NOT executed
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            </div>
          )}

          {/* TAB CONTENT 4: FINANCIAL IMMUTABLE LEDGER */}
          {activeTab === 'ledger' && (
            <div className="r4m-admin-page r4m-admin-page--ledger space-y-4">
              <AdminSnapshotFreshness section="Ledger" loadedAt={dashboardLoadedAt} loading={dashboardLoading} stale={dashboardStale} />
              <LedgerQueueSummary rows={dashboardData.pendingSettlements} />
              {/* Pending Settlements — claims that have physically handed over
                  the item but whose real M-Pesa payout is still inside the
                  dispute window. The server now records automatic approval
                  after the configured review period, then starts eligible payouts
                  through the existing release lock and final safety checks.
                  Admin approval and manual recovery remain available for
                  exceptional cases; neither is required for ordinary claims. */}
              <div className="bg-[var(--appearance-surface)] border border-[var(--appearance-border)] rounded-2xl shadow-sm p-5 space-y-3">
                <div>
                  <h3 className="text-heading font-extrabold text-[var(--appearance-text-primary)]">Pending Settlements</h3>
                  <p className="text-caption text-[var(--appearance-text-muted)]">
                    Handover confirmed, payout booked, and the configured review period running. When it ends, the server records approval and initiates eligible payouts automatically if every safety check passes. Admins can monitor progress, pause payouts and investigate exceptions. Manual approval and recovery remain available for exceptional cases; a submitted transfer is never reported as paid until the provider confirms it.
                  </p>
                </div>

                {settlementRefusalBanner && (
                  <div
                    role="alert"
                    aria-live="assertive"
                    className="flex items-start gap-2 rounded-standard border-2 border-[var(--appearance-danger)] bg-[var(--appearance-surface-muted)] px-4 py-3 text-small font-semibold text-[var(--appearance-danger)]"
                  >
                    <AlertTriangle size={ICON_SIZE.emphasis} className="mt-0.5 shrink-0" aria-hidden={true} />
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="font-extrabold">
                        {`Payout refused for claim ${settlementRefusalBanner.claimId}`}
                      </p>
                      <p className="font-mono text-caption">{settlementRefusalBanner.code}</p>
                      <p>{settlementRefusalBanner.message}</p>
                      <a
                        href={`#settlement-row-${settlementRefusalBanner.claimId}`}
                        className="underline font-bold"
                      >
                        {`Go to claim ${settlementRefusalBanner.claimId} in Pending Settlements`}
                      </a>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSettlementRefusalBanner(null)}
                      aria-label={'Dismiss payout refusal for this session'}
                      className="shrink-0 px-1 font-bold leading-none hover:opacity-80"
                    >
                      ×
                    </button>
                  </div>
                )}
                {(!dashboardData.pendingSettlements || dashboardData.pendingSettlements.length === 0) ? (
                  <p className="text-center text-[var(--appearance-text-muted)] text-caption py-4">No claims currently in the settlement review or payout queue.</p>
                ) : (
                  <div className="min-w-0 space-y-2 break-words">
                    {dashboardData.pendingSettlements.map((ps: any) => {
                      const settleAtDate = ps.settleAt ? new Date(ps.settleAt) : null;
                      // A missing or unparseable settle_at is NOT due — both read
                      // as "the review window has not elapsed", the fail-closed
                      // default the server applies to the same field.
                      const hasValidSettleAt = settleAtDate !== null && !Number.isNaN(settleAtDate.getTime());
                      const isDue = hasValidSettleAt && settleAtDate.getTime() <= Date.now();
                      const claimIsReleasing = ps.claimStatus === 'releasing';
                      // Fail closed on the approval too: only the persisted
                      // column counts, so a payload that omits the field can
                      // never read as approved.
                      const hasApproval = ps.hasSettlementApproval === true;
                      // GATE 2 — the approval snapshot exactly as the server
                      // described it. A payload that omits or malforms it fails
                      // closed to an explicit "unavailable" state; this view never
                      // calculates an approved amount of its own, and never falls
                      // back to the claim fee.
                      const approvalSnapshot = ps.settlementApproval && typeof ps.settlementApproval === 'object' ? ps.settlementApproval : null;
                      const approvalState: string = typeof approvalSnapshot?.state === 'string'
                        ? approvalSnapshot.state
                        : hasApproval ? 'unavailable' : 'not_approved';
                      const approvedTotal: string | null = typeof approvalSnapshot?.authorizedTotal === 'string'
                        ? approvalSnapshot.authorizedTotal
                        : null;
                      const approvedLedgerRows: any[] = Array.isArray(approvalSnapshot?.ledgerRows)
                        ? approvalSnapshot.ledgerRows
                        : [];
                      const isApproving = isActionInFlight(consoleActions.inFlight, settlementApprovalActionKey(ps.claimId));
                      const isInitiating = isActionInFlight(consoleActions.inFlight, settlementInitiateActionKey(ps.claimId));
                      const isReleasing = isActionInFlight(consoleActions.inFlight, legacySettlementReleaseActionKey(ps.claimId));
                      // D-2B-B BATCH 4 — the combined action is its own in-flight
                      // identity: it neither masks nor is masked by the approval or
                      // the initiation already running for this claim.
                      const isApprovingAndPaying = isActionInFlight(consoleActions.inFlight, settlementApproveAndPayActionKey(ps.claimId));
                      // The payout confirmation is PER CLAIM: it is open for this
                      // row only while this row is the settlement being confirmed.
                      const payoutConfirmOpen = isPayoutConfirmationOpenFor(consoleActions, ps.claimId);
                      const reasonStepOpen = settlementApprovalPrompt?.claimId === ps.claimId;
                      const approveAndPayStepOpen = settlementApproveAndPayPrompt?.claimId === ps.claimId;
                      // PHASE 3 — the server's read-only checklist for THIS row.
                      // A missing/erroring checklist does not invent readiness;
                      // the server still decides every condition on initiation.
                      const readiness = settlementReadinessById[ps.claimId] ?? null;
                      const readinessLoading = settlementReadinessLoadingById[ps.claimId] === true;
                      const readinessError = settlementReadinessErrorById[ps.claimId] || null;
                      return (
                        <div
                          key={ps.claimId}
                          id={`settlement-row-${ps.claimId}`}
                          className={
                            settlementFocusClaimId === ps.claimId
                              ? 'border border-[var(--appearance-primary)] ring-2 ring-[var(--appearance-primary)] rounded-xl p-3 bg-[var(--appearance-surface)] space-y-3'
                              : 'border border-[var(--appearance-border)] rounded-xl p-3 bg-[var(--appearance-surface-muted)]/40 space-y-3'
                          }
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="text-caption">
                              <span className="font-mono font-bold text-[var(--appearance-text-primary)]">{ps.claimId}</span>
                              <span className="text-[var(--appearance-text-muted)]/60 mx-1.5">·</span>
                              <span className="text-[var(--appearance-text-muted)]">Item {ps.itemId}</span>
                              <span className="text-[var(--appearance-text-muted)]/60 mx-1.5">·</span>
                              <span className={`font-bold ${isDue ? 'text-status-success' : 'text-status-warning'}`}>
                                {claimIsReleasing ? 'Automatic payout processing' : settleAtDate ? (isDue ? 'Automatic payout due' : `Review closes ${settleAtDate.toLocaleString()}`) : 'No settle time set'}
                              </span>
                              {ps.lockedTotalFee !== null && (
                                <span className="text-[var(--appearance-text-muted)]"> · KES {ps.lockedTotalFee} claim fee</span>
                              )}
                              {typeof ps.platformFee === 'string' && (
                                <span className="text-[var(--appearance-text-muted)]"> · KES {ps.platformFee} platform share (not paid to a recipient)</span>
                              )}
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              {/* Step 1 — records the sign-off and its reason. It
                                  moves no money and never initiates. */}
                              <Button
                                variant="primary"
                                size="sm"
                                loading={isApproving}
                                disabled={hasApproval || !hasValidSettleAt || claimIsReleasing || reasonStepOpen || isInitiating || isReleasing || approveAndPayStepOpen}
                                onClick={() => promptSettlementApproval(ps.claimId)}
                              >
                                {'Record manual approval'}
                              </Button>
                              {/* Step 2 — the money. Offered only once the
                                  dashboard reports a durable approval AND an
                                  elapsed review window; the server still decides,
                                  and its refusal reasons are shown verbatim.
                                  D-2B-B BATCH 2 — this control no longer pays on
                                  the first click: it OPENS the confirmation step
                                  rendered below this row's reason step, and only
                                  an explicit confirmation there reaches the route.
                                  The gate is now ONE pure helper: both persisted
                                  preconditions, every sibling in-flight action and a
                                  SERVER readiness result of exactly `ready: true`.
                                  A missing, loading or failed readiness check keeps
                                  this control disabled. */}
                              <Button
                                variant="accent"
                                size="sm"
                                loading={isInitiating}
                                disabled={!canInitiateSettlementPayout({
                                  hasApproval,
                                  isDue,
                                  busy:
                                    claimIsReleasing ||
                                    isApproving ||
                                    isReleasing ||
                                    isApprovingAndPaying ||
                                    approveAndPayStepOpen ||
                                    isInitiating ||
                                    reasonStepOpen,
                                  readiness,
                                  readinessLoading,
                                  readinessError,
                                })}
                                onClick={() => promptSettlementPayoutConfirmation(ps.claimId)}
                              >
                                {'Manual payout recovery'}
                              </Button>
                              {/* D-2B-B BATCH 4 — "Approve & pay". The combined path
                                  for a due settlement with NO approval on file: it
                                  records the approval and initiates the payout in ONE
                                  password-confirmed action, through the same approval
                                  CAS and the same release CAS + executor as the two
                                  controls above. Offered only while no approval is on
                                  file, so it can never become a shortcut around the
                                  review of an approval that already exists, and
                                  disabled until the review window has elapsed, because
                                  the server refuses an unelapsed settle_at regardless. */}
                              {!hasApproval && (
                                <Button
                                  variant="accent"
                                  size="sm"
                                  loading={isApprovingAndPaying}
                                  disabled={!isDue || claimIsReleasing || isApproving || isInitiating || isReleasing || reasonStepOpen}
                                  onClick={() => promptSettlementApproveAndPay(ps.claimId)}
                                >
                                  {'Manual approve & pay'}
                                </Button>
                              )}
                            </div>
                          </div>

                          {/* ADM-002 — WHY THESE CONTROLS ARE UNAVAILABLE.
                              The disabled expressions above are deliberately
                              unchanged; this explains the eligibility condition
                              behind them. Approval and payout share the settle_at
                              gate because db.approveSettlement() itself refuses an
                              unelapsed review window ('outside_review_window'), so
                              an enabled "Approve settlement" button before the
                              window closes would promise an action the server must
                              reject. Nothing here is a security control: the
                              server re-decides every condition on the request. */}
                          {!hasValidSettleAt ? (
                            <p className="text-caption text-[var(--appearance-text-muted)]">
                              {'Automatic approval and payout are blocked because this handover has no readable settlement deadline. Review the handover record before any payout can proceed.'}
                            </p>
                          ) : !isDue ? (
                            <p className="text-caption text-[var(--appearance-text-muted)]">
                              {hasApproval
                                ? `Settlement approval is already recorded. Automatic payout initiation follows when the configured review period closes at ${settleAtDate!.toLocaleString()}, provided all safeguards pass.`
                                : `The server will automatically approve this claim after the review period closes at ${settleAtDate!.toLocaleString()} and initiate payout if every safeguard passes. No Admin action is required.`}
                            </p>
                          ) : claimIsReleasing ? (
                            <p className="text-caption text-[var(--appearance-text-muted)]">
                              {'The automatic payout executor has acquired this claim. Provider confirmation is still pending; do not start another payout.'}
                            </p>
                          ) : (
                            <p className="text-caption text-[var(--appearance-text-muted)]">
                              {'The review period has elapsed. The server automatically records approval and initiates eligible payouts; no Admin action is required. Manual recovery remains available for exceptional cases after the provider and ledger state have been checked.'}
                            </p>
                          )}

                          <SettlementReadinessChecklist
                            readiness={readiness}
                            loading={readinessLoading}
                            error={readinessError}
                          />

                          {/* The approval fact is read from the persisted column,
                              never inferred from the presence of a control. */}
                          <p className="text-caption text-[var(--appearance-text-muted)]">
                            {hasApproval
                              ? `${ps.settlementApprovedBy === 'SYSTEM_AUTO_REVIEW_WINDOW' ? 'Automatically approved by Return4me' : `Manually approved by ${ps.settlementApprovedBy || 'an administrator'}`}${ps.settlementApprovedAt ? ` at ${new Date(ps.settlementApprovedAt).toLocaleString()}` : ''}. Automatic payout initiation remains subject to the server's final safety checks.`
                              : 'Automatic approval has not yet been recorded. The settlement worker will record it and initiate payout when all checks pass; no routine Admin action is required.'}
                          </p>

                          {/* GATE 2 — WHAT the approval covered, from the
                              PERSISTED snapshot the server described. The approved
                              total is rendered only when that snapshot is
                              readable; every other case is NAMED (legacy,
                              incomplete/unreadable, or unavailable in this
                              payload), so the console can never show a freshly
                              calculated amount in its place. The rows listed are
                              the exact payout rows the server compares, annotated
                              with the amount BOOKED on each row. */}
                          {hasApproval && (
                            <div className="space-y-1 border-t border-[var(--appearance-border)] pt-2 text-caption text-[var(--appearance-text-muted)]">
                              {approvalState === 'authorized' && approvedTotal !== null ? (
                                <>
                                  <p>
                                    <span className="font-bold text-[var(--appearance-text-primary)]">{`Approved payout total KES ${approvedTotal}`}</span>
                                    {approvedLedgerRows.length > 0
                                      ? ' across these payout rows, each shown with the amount booked on it:'
                                      : ' (no covered payout rows were recorded).'}
                                  </p>
                                  {approvedLedgerRows.map((row: any) => (
                                    <p key={String(row?.ledgerEntryId)} className="font-mono text-caption">
                                      {`${row?.role === 'agent' ? 'agent' : 'finder'}:${String(row?.ledgerEntryId)} — ${
                                        row?.ledgerRowFound === false
                                          ? 'row not found in the current ledger'
                                          : typeof row?.bookedAmount === 'string'
                                            ? `KES ${row.bookedAmount} booked`
                                            : 'booked amount unreadable'
                                      }`}
                                    </p>
                                  ))}
                                  <p>
                                    {'Recipients are paid the booked amount on each payout row; the platform share shown above is retained and is not paid to a recipient.'}
                                  </p>
                                  {approvalSnapshot?.bookedRowsAgreeWithApproval === false && (
                                    <p className="font-bold text-status-warning">
                                      {'The booked payout rows no longer add up to the approved total. The server refuses this payout until the claim and the approval are reviewed.'}
                                    </p>
                                  )}
                                  {approvedLedgerRows.some((row: any) => row?.ledgerRowRoleMatches === false) && (
                                    <p className="font-bold text-status-warning">
                                      {'A covered ledger row is not the payout leg its approval records. The server refuses this payout until it is reviewed.'}
                                    </p>
                                  )}
                                </>
                              ) : (
                                <p>
                                  {approvalState === 'legacy'
                                    ? 'This approval predates approved-amount storage, so the approved total and covered payout rows are not available. The payout remains bound to the payout rows booked at handover and is refused if any row or amount has changed.'
                                    : approvalState === 'incomplete' || approvalState === 'unreadable' || approvalState === 'unavailable'
                                      ? 'The approval on file carries no readable amount/row record, so the approved total and covered payout rows cannot be shown. The server refuses this payout until the claim and the approval are reviewed.'
                                      : 'The approved total and covered payout rows are unavailable in this dashboard payload.'}
                                </p>
                              )}
                            </div>
                          )}

                          {/* The reason step, inline in this row and NOT a new
                              dialog: it collects the REQUIRED reason the approval
                              mutation is unreachable without, and cancelling it
                              sends nothing and records nothing. */}
                          {reasonStepOpen && (
                            <div className="space-y-3 border-t border-[var(--appearance-border)] pt-3">
                              <Textarea
                                label={'Reason (recorded in the audit log)'}
                                id={'settlement-approval-reason-' + ps.claimId}
                                rows={3}
                                value={settlementApprovalReason}
                                onChange={(e) => {
                                  setSettlementApprovalReason(e.target.value);
                                  if (settlementApprovalReasonError) setSettlementApprovalReasonError('');
                                }}
                                required
                                error={settlementApprovalReasonError || undefined}
                                hint={'Required. Recording the approval does not pay the claim: the payout is a separate step and is refused until an approval is on file.'}
                              />
                              <div className="flex flex-wrap justify-end gap-2">
                                <Button variant="secondary" size="sm" onClick={closeSettlementApprovalPrompt}>
                                  {'Cancel'}
                                </Button>
                                <Button variant="primary" size="sm" loading={isApproving} onClick={confirmSettlementApproval}>
                                  {'Record approval'}
                                </Button>
                              </div>
                            </div>
                          )}

                          {/* D-2B-B BATCH 2 — THE IRREVERSIBLE STEP IS CONFIRMED,
                              NOT CLICKED ONCE. Clicking "Initiate payout" only opens
                              this step (no request, no state change); this is where
                              the payout is actually confirmed. The step is INLINE,
                              in the same row, exactly like the reason step above,
                              so the panel still introduces no new dialog. */}
                          {payoutConfirmOpen && (
                            <SettlementPayoutConfirmation
                              claimId={ps.claimId}
                              itemId={ps.itemId}
                              lockedTotalFee={typeof ps.lockedTotalFee === 'number' ? ps.lockedTotalFee : null}
                              approvalState={approvalState}
                              approvedTotal={approvedTotal}
                              approvedLedgerRows={approvedLedgerRows}
                              approvedRowsAgree={typeof approvalSnapshot?.bookedRowsAgreeWithApproval === 'boolean' ? approvalSnapshot.bookedRowsAgreeWithApproval : null}
                              payoutRecipients={Array.isArray(ps.payoutRecipients) ? ps.payoutRecipients : null}
                              password={settlementPayoutPassword}
                              onPasswordChange={(e) => {
                                setSettlementPayoutPassword(e.target.value);
                                if (settlementPayoutPasswordError) setSettlementPayoutPasswordError('');
                              }}
                              passwordError={settlementPayoutPasswordError}
                              submitting={isInitiating}
                              onCancel={cancelSettlementPayoutConfirmation}
                              onConfirm={() => confirmSettlementPayout(ps.claimId)}
                            />
                          )}

                          {/* D-2B-B BATCH 4 — the combined step, inline in the same
                              row and no new dialog. It names the claim, the item and
                              (when the payload carries one) the amount, collects the
                              REQUIRED approval reason AND the administrator's own
                              password, and sends nothing until the operator confirms.
                              Cancelling drops the password from state and records
                              nothing. */}
                          {approveAndPayStepOpen && (
                            <SettlementApproveAndPayConfirmation
                              claimId={ps.claimId}
                              itemId={ps.itemId}
                              lockedTotalFee={typeof ps.lockedTotalFee === 'number' ? ps.lockedTotalFee : null}
                              approvalState={approvalState}
                              approvedTotal={approvedTotal}
                              approvedLedgerRows={approvedLedgerRows}
                              approvedRowsAgree={typeof approvalSnapshot?.bookedRowsAgreeWithApproval === 'boolean' ? approvalSnapshot.bookedRowsAgreeWithApproval : null}
                              payoutRecipients={Array.isArray(ps.payoutRecipients) ? ps.payoutRecipients : null}
                              reason={settlementApproveAndPayReason}
                              onReasonChange={(e) => {
                                setSettlementApproveAndPayReason(e.target.value);
                                if (settlementApproveAndPayReasonError) setSettlementApproveAndPayReasonError('');
                              }}
                              reasonError={settlementApproveAndPayReasonError}
                              password={settlementApproveAndPayPassword}
                              onPasswordChange={(e) => {
                                setSettlementApproveAndPayPassword(e.target.value);
                                if (settlementApproveAndPayPasswordError) setSettlementApproveAndPayPasswordError('');
                              }}
                              passwordError={settlementApproveAndPayPasswordError}
                              submitting={isApprovingAndPaying}
                              onCancel={closeSettlementApproveAndPayPrompt}
                              onConfirm={confirmSettlementApproveAndPay}
                            />
                          )}

                          {/* D-2B-B BATCH 3 — NO SECOND MONEY PATH. Batch 2 kept the
                              legacy manual release behind a closed disclosure, which
                              still left a second, misleading affordance one keystroke
                              away from the supported action. The pending-settlement
                              interface renders no legacy release control anywhere.
                              BATCH 4 ADDS NO PATH EITHER: "Approve & pay" above is the
                              SAME approval CAS and the SAME release CAS + executor as
                              the two single-purpose controls, confirmed once behind a
                              password — it is not a third way to move money.
                              NOTHING SERVER-SIDE WAS REMOVED: the legacy endpoint, its
                              durable-approval + elapsed-window checks and the handler
                              that reaches it all stay (see docs/api.md and
                              docs/claims-and-payments.md), and `isReleasing` above
                              still makes an in-flight legacy release gate every
                              supported control. */}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* STEP 5 — the drawn transactions card: filter card, table card with
                  the pager in its footer strip, and the read-only detail drawer.
                  The rows are the ones this dashboard read already returned; the
                  component makes no request and changes no value. */}
              <LedgerTransactions
                rows={dashboardData.ledger}
                regionLabel={'Recent ledger transactions'}
              />
            </div>
          )}

          {/* TAB CONTENT 5: MANUAL REVIEW QUEUE */}
          {activeTab === 'review' && (
            <div className="r4m-admin-page r4m-admin-page--review r4m-admin-recovery-workspace space-y-6">
              <AdminSnapshotFreshness section="Manual Review" loadedAt={dashboardLoadedAt} loading={dashboardLoading} stale={dashboardStale} />
              {/* Supporting context for the review queue. The page-level h1 and
                  section description come from the console title band (the nav
                  registry), so this is deliberately NOT a heading. */}
              <p className="text-caption text-[var(--appearance-text-muted)] max-w-2xl">
                These items have low OCR confidence, missing details, or require administrator correction. Oldest flagged items appear first.
              </p>
              {/* STEP 12 (GROUP H - item 11) — the drawn KPI strip: FLAGGED ITEMS /
                  WITHOUT A HUB / WITH A HUB / CATEGORY PROPOSALS. The three
                  pressable-looking metric divs this replaces stated the same queue
                  counts but could not be operated, and their hints claimed work they
                  did not do. Every figure here is a count of rows the board below
                  can show; the fourth is the pending proposal count the Categories
                  tab already loads, and its hint says where those are decided. */}
              <AdminKpiStrip
                label={'Manual review queue summary'}
                items={reviewQueueTiles(
                  summarizeReviewQueue(dashboardData.items, categoryProposals),
                )}
              />

              {selectedReviewItem ? (
                <div className="bg-[var(--appearance-surface)] border border-[var(--appearance-border)] rounded-2xl p-6 md:p-8 shadow-sm space-y-6 max-w-2xl mx-auto">
                  <div className="flex justify-between items-center border-b border-[var(--appearance-border)] pb-3">
                    <h3 className="text-heading font-extrabold text-[var(--appearance-text-primary)]">Reviewing Item: {selectedReviewItem.id}</h3>
                    <Button variant="ghost" size="sm" onClick={() => setSelectedReviewItem(null)}>
                      Back to list
                    </Button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Left: Finder Photo */}
                    <div className="min-w-0 space-y-2 break-words">
                      <span className="text-caption font-extrabold text-[var(--appearance-text-muted)] uppercase tracking-widest block">Uploaded Photo</span>
                      <div className="border border-[var(--appearance-border)] rounded-2xl overflow-hidden bg-[var(--appearance-surface-muted)] aspect-[4/3] flex items-center justify-center">
                        <img
                          src={selectedReviewItem.photo_url}
                          alt="Document to review"
                          className="w-full h-full object-contain fade-in"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                    </div>

                    {/* Right: Correction Form */}
                    <form onSubmit={handleSaveReview} className="space-y-4">
                      <Select
                        label="Item Category"
                        id="review-category"
                        value={reviewCategoryId}
                        onChange={(e) => {
                          const nextCategoryId = e.target.value;
                          const nextCategory = categories.find((category: any) => category.id === nextCategoryId);
                          setReviewCategoryId(nextCategoryId);
                          if (!nextCategory || nextCategory.is_sensitive_document === false) {
                            setReviewOcrNumber('');
                            setReviewOcrName('');
                          }
                        }}
                        disabled={adminCategoriesLoading || Boolean(selectedReviewItem.verified_category_id)}
                      >
                          {adminCategoriesLoading ? (
                            <option value="">Loading categories...</option>
                          ) : (
                            (() => {
                              // CAT-04 / F-5 — this selector must be driven by the ADMIN
                              // category dataset (every category, active or inactive), not
                              // by the public active-only list. The review endpoint
                              // deliberately accepts an inactive category so a legacy item
                              // can be preserved, and the panel must be able to show that
                              // category. Sourcing it from the public list left an inactive
                              // current category with no matching <option>: the browser then
                              // rendered the control blank while the form still submitted
                              // the (correct) state value — a display/state mismatch.
                              // C1-A — availability follows what this control
                              // renders: the English name. `name_sw` is retained
                              // bilingual data that no customer surface reads (see
                              // the C1 audit), so an absent/empty Swahili name must
                              // not hide a category the review panel may assign.
                              const selectable = adminCategories.filter(cat => cat.name_en);
                              const invalidCount = adminCategories.length - selectable.length;
                              if (invalidCount > 0) {
                                console.warn(`[AdminView] Filtered out ${invalidCount} categories with no English name from rendering.`);
                              }
                              // Belt and braces: if the item's current category is not in
                              // the fetched list at all, still render it so the control can
                              // never misrepresent what is about to be submitted.
                              const currentMissing = reviewCategoryId
                                && !selectable.some((cat: any) => cat.id === reviewCategoryId);
                              return (
                                <>
                                  {currentMissing && (
                                    <option key={reviewCategoryId} value={reviewCategoryId}>
                                      {`${reviewCategoryId} — not in the category list`}
                                    </option>
                                  )}
                                  {selectable.map(cat => (
                                    <option key={cat.id} value={cat.id}>
                                      {cat.is_active === false ? `${cat.name_en} — Inactive` : cat.name_en}
                                    </option>
                                  ))}
                                </>
                              );
                            })()
                          )}
                      </Select>
                      {selectedReviewItem.verified_category_id && (
                        <div role="note" aria-label="Verified category correction restriction" className="r4m-admin-governance-notice">
                          <ShieldAlert size={ICON_SIZE.ui} aria-hidden="true" />
                          <p>The Agent-verified category is locked here. A correction requires Owner authorization and repricing; a dedicated correction screen is not yet available.</p>
                        </div>
                      )}

                      {/* Reassign Agent Dropdown */}
                      {/* STAGE 3B-6D — WHAT THIS LIST IS, AND WHAT IT NOW SHOWS.
                          Every option comes from the candidate projection: only hubs
                          the SERVER marked actionable are selectable (the old filter
                          was `status === 'active'`, which is the business-approval
                          axis alone and would have offered a hub that cannot receive
                          work). Each option states the hub's service area, its
                          relationship to this item and — only when both coordinate
                          pairs are usable — the distance. Hubs that are not eligible
                          are listed underneath with the reason, so a hub never
                          silently disappears from the console. */}
                      <Select
                        label="Assigned Agent Hub"
                        id="review-assigned-agent"
                        value={reviewAssignedAgentId}
                        onChange={(e) => {
                          // The confirmation belongs to the hub it was given for:
                          // carrying a ticked box onto a DIFFERENT hub would turn a
                          // deliberate cross-county override into an accidental one,
                          // and the server's flag is per-request, not per-hub.
                          setReviewAssignedAgentId(e.target.value);
                          setReviewGeographyAck(false);
                        }}
                      >
                          <option value="">-- Select Agent Hub --</option>
                          {(() => {
                            const selectable = selectableAssignmentCandidates(reviewAssignmentCandidates);
                            // The item's CURRENT holder is always rendered, even when
                            // it has become non-actionable: the control must never sit
                            // blank while the form still holds an agent id (the same
                            // display/state mismatch the category selector documents).
                            const current = findAssignmentCandidate(reviewAssignmentCandidates, reviewAssignedAgentId);
                            const currentIsListed = !!current && current.selectable === true;
                            return (
                              <>
                                {current && !currentIsListed && (
                                  <option key={current.id} value={current.id}>
                                    {describeAssignmentCandidate(current)} — current holder, not eligible for new work
                                  </option>
                                )}
                                {selectable.map(candidate => (
                                  <option key={candidate.id} value={candidate.id}>
                                    {describeAssignmentCandidate(candidate)}
                                  </option>
                                ))}
                              </>
                            );
                          })()}
                      </Select>
                      {(() => {
                        const excluded = excludedAssignmentCandidates(reviewAssignmentCandidates);
                        if (excluded.length === 0) return null;
                        return (
                          <p className="text-caption text-[var(--appearance-text-muted)]">
                            Not selectable — {excluded.map(candidate => candidate.businessName).join(', ')}:{' '}
                            {excluded.length === 1 ? 'this hub cannot' : 'these hubs cannot'} receive items right now
                            (eligibility is decided by the server, not by the hub's recorded status).
                          </p>
                        );
                      })()}

                      {/* STAGE 3B-6D — THE GEOGRAPHY BEHIND THIS CHOICE.
                          The comparison is the server's own function. A hub in a
                          different county is a legitimate choice, but never an
                          accidental one: the operator must confirm it, and the
                          server refuses the save without that confirmation. */}
                      {(() => {
                        if (!reviewAssignedAgentId) return null;
                        const chosenCandidate = findAssignmentCandidate(reviewAssignmentCandidates, reviewAssignedAgentId);
                        if (!chosenCandidate) return null;
                        const assessment = assessAssignmentGeography({
                          itemCounty: selectedReviewItem.found_county,
                          itemAdministrativeUnitId: selectedReviewItem.administrative_unit_id,
                          agentCounty: chosenCandidate.county,
                          agentAdministrativeUnitId: chosenCandidate.administrativeUnitId,
                        });
                        return (
                          <div
                            className={
                              assessment.requires_acknowledgement
                                ? 'rounded-xl border border-[var(--appearance-danger)] bg-[var(--appearance-surface-muted)] p-3 space-y-2'
                                : 'rounded-xl border border-[var(--appearance-border)] bg-[var(--appearance-surface-muted)] p-3 space-y-1'
                            }
                          >
                            <p className="text-caption font-bold text-[var(--appearance-text-primary)]">
                              Service geography: {assessment.summary}
                            </p>
                            <p className="text-caption text-[var(--appearance-text-muted)]">
                              Item county: {assessment.item_county || 'not recorded'} · Hub county: {assessment.agent_county || 'not recorded'}
                            </p>
                            {/* THE RELATIONSHIP IN WORDS, AND A DISTANCE ONLY WHEN IT
                                EXISTS. A number appears only when the item's report
                                position AND the hub's recorded position are both valid
                                coordinates; otherwise this line says the distance is
                                unavailable (and why) instead of inventing a centroid,
                                an estimate or a "0 km". */}
                            <p className="text-caption text-[var(--appearance-text-muted)]">
                              {chosenCandidate.relationLabel} Distance: {chosenCandidate.distanceLabel}
                              {chosenCandidate.distanceKm === null ? ' (no usable coordinate on the item, the hub, or both).' : ''}
                            </p>
                            {assessment.requires_acknowledgement && (
                              <label htmlFor="review-geography-ack" className="flex items-start gap-2 text-caption font-bold text-[var(--appearance-danger)]">
                                <input
                                  id="review-geography-ack"
                                  type="checkbox"
                                  checked={reviewGeographyAck}
                                  onChange={(e) => setReviewGeographyAck(e.target.checked)}
                                  disabled={reviewSaving}
                                  className="mt-0.5"
                                />
                                <span>
                                  I am assigning this item to a hub in a different county on purpose.
                                </span>
                              </label>
                            )}
                          </div>
                        );
                      })()}

                      {/* STAGE 3B-3 — THE REASON THE SERVER NOW REQUIRES.
                          Shown whenever this panel could change who holds the
                          item (assign, reassign, or remove), with the refusal
                          inline so the operator never has to guess why a save
                          was rejected, and the selected hub is never cleared by
                          a failed validation. */}
                      <Textarea
                        label="Reason for the assignment decision"
                        id="review-assignment-reason"
                        value={reviewAssignmentReason}
                        onChange={(e) => {
                          setReviewAssignmentReason(e.target.value);
                          setReviewReasonError('');
                        }}
                        disabled={reviewSaving}
                        rows={3}
                        placeholder="e.g. Nearest hub is closed for the week; routing to the next hub in the same sub-county."
                        hint="Required when you assign, reassign or remove an Agent, and stored with the assignment record. Do not include the claimant's or finder's phone number, email address or ID number."
                        error={reviewReasonError || undefined}
                      />

                      {selectedReviewItem.assigned_agent_id && (
                        <Button
                          type="button"
                          variant="danger"
                          disabled={reviewSaving}
                          onClick={() => handleRemoveAssignedAgent(selectedReviewItem.id)}
                        >
                          <span>Remove Assigned Agent</span>
                        </Button>
                      )}

                      {/* Assignment Metadata Info */}
                      {selectedReviewItem.agent_assignment_method && (
                        <div className="p-2.5 bg-[var(--appearance-surface-muted)] border border-[var(--appearance-border)] rounded-xl text-caption font-mono text-[var(--appearance-text-muted)] space-y-1">
                          <p className="font-sans font-bold text-[var(--appearance-text-primary)]">Assignment Metadata:</p>
                          <p>Method: <span className="font-bold text-[var(--appearance-text-primary)]">{selectedReviewItem.agent_assignment_method}</span></p>
                          {/* GEO-E1 — the routing-evidence confidence tier, DERIVED server-side
                              from the assignment method and exposed only on the admin DTO.
                              "high" = coordinate-based, "medium" = forward-geocoded,
                              "manual" = human review. It never implies verified geography. */}
                          {selectedReviewItem.agent_assignment_confidence && (
                            <p>Evidence Confidence: <span className="font-bold text-[var(--appearance-text-primary)]">{selectedReviewItem.agent_assignment_confidence}</span></p>
                          )}
                          {selectedReviewItem.agent_assignment_distance_km !== null && (
                            <p>Calculated Distance: <span className="font-bold text-[var(--appearance-text-primary)]">{parseFloat(selectedReviewItem.agent_assignment_distance_km).toFixed(2)} km</span></p>
                          )}
                          {selectedReviewItem.needs_manual_agent_reassignment ? (
                            <p className="text-status-danger font-sans font-extrabold uppercase animate-pulse">Reassigned to Default Backup Agent (Needs Manual Correction)</p>
                          ) : (
                            <p className="text-status-success font-sans font-extrabold uppercase">Successfully Auto-Assigned</p>
                          )}
                        </div>
                      )}

                      <div className="flex items-center space-x-2 py-1">
                        <input
                          type="checkbox"
                          id="reviewIsDescriptionOnly"
                          checked={reviewIsDescriptionOnly}
                          onChange={(e) => {
                            setReviewIsDescriptionOnly(e.target.checked);
                            if (e.target.checked) {
                              setReviewOcrNumber('');
                              setReviewOcrName('');
                            }
                          }}
                          className="rounded text-[var(--appearance-primary)] h-4 w-4"
                        />
                        <label htmlFor="reviewIsDescriptionOnly" className="text-caption font-bold text-[var(--appearance-text-primary)]">
                          Mark as Description-Only Item (e.g. keys, bags)
                        </label>
                      </div>

                      {reviewIsDescriptionOnly ? (
                        <Textarea
                          label="Free-text Description"
                          id="review-description"
                          value={reviewDescription}
                          onChange={(e) => setReviewDescription(e.target.value)}
                          placeholder="Write a clear, searchable description of the item (e.g. 'Key ring with a black fob and 3 keys')"
                          required
                        />
                      ) : categories.find((category: any) => category.id === reviewCategoryId) &&
                        categories.find((category: any) => category.id === reviewCategoryId)?.is_sensitive_document !== false ? (
                        <>
                          <Input
                            label="Document / ID Number (optional)"
                            id="review-ocr-number"
                            type="text"
                            value={reviewOcrNumber}
                            onChange={(e) => setReviewOcrNumber(e.target.value)}
                            placeholder="Only enter if confirmed; not retained"
                          />
                          <p className="text-caption text-[var(--appearance-text-muted)]">Optional. The full number is used only for matching; the server stores an HMAC, never the plaintext value. You can save the review without a number.</p>

                          <Input
                            label="Name on Document (optional)"
                            id="review-ocr-name"
                            type="text"
                            value={reviewOcrName}
                            onChange={(e) => setReviewOcrName(e.target.value)}
                            placeholder="Only enter if confirmed; a masked clue is retained"
                          />
                          <p className="text-caption text-[var(--appearance-text-muted)]">Any name entered here is converted to a masked matching clue before storage.</p>
                        </>
                      ) : (
                        <p className="text-caption text-[var(--appearance-text-muted)]">Document identity fields are unavailable for this category. No document number or holder name will be retained.</p>
                      )}

                      <div className="flex gap-2">
                        <Button type="submit" variant="primary" loading={reviewSaving} disabled={reviewSaving} className="flex-1">
                          <span>Save Correction</span>
                          <ArrowRight size={ICON_SIZE.ui} aria-hidden="true" />
                        </Button>
                        <Button
                          type="button"
                          variant="danger"
                          disabled={reviewSaving}
                          onClick={() => handleRejectAsSpam(selectedReviewItem.id)}
                        >
                          Reject as Spam
                        </Button>
                      </div>
                    </form>
                  </div>
                </div>
              ) : (
                (() => {
                  // STEP 12 (GROUP H - item 11) — THE DRAWN MANUAL REVIEW BOARD.
                  //
                  // The drawing paints ONE card: a search field, three chips and a
                  // Period select above a six-column table whose footer strip states
                  // the row window and carries Previous / Next, with the selected
                  // row's panel beside it. This replaces the stack of full-detail
                  // cards below it - cards that printed the same fields one item at
                  // a time, and had no table, no pager and no selection.
                  //
                  // WHERE THE ROWS COME FROM. The predicate below is the rule this
                  // tab has always applied - flagged, neither archived nor withdrawn
                  // - stated here as it was before this board existed, so the KPI
                  // strip above (which counts with `reviewInQueue`, the same rule as
                  // a function) and the table below can never disagree.
                  const queueRows = dashboardData.items.filter(
                    (item: any) => item.flaggedForReview && !item.archived_at && !item.withdrawn_at,
                  );
                  const filters = { search: reviewSearch, quick: reviewQuick, period: reviewPeriod };
                  const filteredRows = filterReviewRows(queueRows, filters);
                  // WHAT THE PANEL DESCRIBES. The selection falls back to the first
                  // row of the page ON SCREEN (not of the whole result set): with 25
                  // rows a page, a pick from another page would otherwise leave the
                  // panel describing a row that is not in the table beside it.
                  const clearReviewFilters = () => {
                    setReviewSearch('');
                    setReviewQuick('all');
                    setReviewPeriod('all');
                  };
                  const resultAnnouncement = (
                    <p
                      className="text-caption text-[var(--appearance-text-muted)]"
                      role="status"
                      aria-live="polite"
                      aria-atomic="true"
                    >
                      {queueRows.length === 0
                        ? 'No flagged items in this dashboard snapshot'
                        : filteredRows.length === 0
                          ? 'No flagged items match your current search and filters'
                          : `Showing ${filteredRows.length} of ${queueRows.length} flagged items`}
                    </p>
                  );

                  // An empty QUEUE and an empty FILTER are different states. Only the
                  // first one means the work is done; the second must keep the card
                  // on screen, because `Clear filters` is the way out of it and the
                  // table it belongs to has no rows to show.
                  if (queueRows.length === 0) {
                    return (
                      <>
                        {resultAnnouncement}
                        <EmptyState
                          icon={CheckCircle}
                          title="All reported items have been reviewed!"
                          description="Review queue is empty."
                        />
                      </>
                    );
                  }

                  const page = paginateReviewRows(filteredRows, reviewPage);
                  const firstRowId = ((page.rows[0] as any)?.id as string | undefined) ?? null;
                  const chosenId =
                    reviewRowId && filteredRows.some((item: any) => item.id === reviewRowId)
                      ? reviewRowId
                      : null;
                  const selectedId = reviewRowId === null ? null : chosenId ?? firstRowId;
                  const selectedRow =
                    selectedId === null
                      ? null
                      : filteredRows.find((item: any) => item.id === selectedId) ?? null;
                  const agentNameById: Record<string, string> = {};
                  for (const agent of dashboardData.agents) {
                    if (agent && typeof agent.id === 'string' && typeof agent.business_name === 'string') {
                      agentNameById[agent.id] = agent.business_name;
                    }
                  }
                  const reviewBusy = reviewSaving || adminActionProcessing;
                  return (
                    <>
                      {resultAnnouncement}
                      {/* THE DRAWN FILTER CARD. `Export CSV` is absent because there
                          is no export endpoint; its slot carries `Clear filters`, the
                          one control this card actually has. */}
                      <div className="r4m-admin-filter-bar">
                        <Input
                          label="Search flagged items"
                          id="review-search"
                          type="text"
                          value={reviewSearch}
                          onChange={(e) => setReviewSearch(e.target.value)}
                          placeholder="Search by reference, item, location or finder..."
                        />

                        <div className="r4m-admin-chip-row">
                          {MANUAL_REVIEW_QUICK_FILTERS.map((chip) => (
                            <button
                              key={chip.key}
                              type="button"
                              className="r4m-admin-chip"
                              aria-pressed={reviewQuick === chip.key}
                              onClick={() => setReviewQuick(chip.key)}
                            >
                              {chip.label}
                            </button>
                          ))}
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <Select
                            label="Period"
                            id="review-period"
                            value={reviewPeriod}
                            onChange={(e) => setReviewPeriod(e.target.value as ManualReviewPeriod)}
                          >
                            {MANUAL_REVIEW_PERIODS.map((period) => (
                              <option key={period.key} value={period.key}>{period.label}</option>
                            ))}
                          </Select>
                          <div className="flex items-end">
                            <Button
                              type="button"
                              variant="outline"
                              onClick={clearReviewFilters}
                              disabled={!reviewHasActiveFilters(filters)}
                            >
                              <span>{'Clear filters'}</span>
                            </Button>
                          </div>
                        </div>
                      </div>

                      {filteredRows.length === 0 ? (
                        <EmptyState
                          icon={Package}
                          title={'No flagged items match your filters'}
                          description={'Adjust the search, the quick filter or the period to see flagged items.'}
                        />
                      ) : (
                        <div className="r4m-admin-case-board">
                          <ManualReviewTable
                            rows={page.rows}
                            regionLabel={'Flagged items in this workspace'}
                            selectedId={selectedId}
                            onSelect={(row) => {
                              const rowId = (row as any)?.id;
                              if (typeof rowId === 'string' && rowId) setReviewRowId(rowId);
                            }}
                            footer={
                              <div className="flex w-full flex-wrap items-center justify-between gap-2">
                                <span>{reviewRowWindowText(page)}</span>
                                <span className="flex flex-wrap items-center gap-2">
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    disabled={page.page <= 1}
                                    aria-label={'Show the previous page of flagged items'}
                                    onClick={() => setReviewPage(page.page - 1)}
                                  >
                                    {'Previous'}
                                  </Button>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    disabled={page.page >= page.pageCount}
                                    aria-label={'Show the next page of flagged items'}
                                    onClick={() => setReviewPage(page.page + 1)}
                                  >
                                    {'Next'}
                                  </Button>
                                </span>
                              </div>
                            }
                            emptyMessage={'No loaded items match the current filters.'}
                          />
                          {/* The panel beside the table. `Reassign agent` and
                              `Remove assigned agent` open the RECORD page instead of
                              writing from here: the assignment reason the server
                              requires lives on that form, and this panel must not
                              become a reason-less second path to the same write. */}
                          <AdminManualReviewDetail
                            item={selectedRow}
                            busy={reviewBusy}
                            agentNameById={agentNameById}
                            onClose={() => setReviewRowId(null)}
                            onOpenRecord={() => {
                              if (selectedRow) startReview(selectedRow);
                            }}
                            onRejectSpam={handleRejectAsSpam}
                            onClearReputation={handleClearReputation}
                          />
                        </div>
                      )}
                    </>
                  );
                })()
              )}

            </div>
          )}

          {/* TAB CONTENT 6: CATEGORIES & PRICING MANAGEMENT */}
          {activeTab === 'categories' && (
            <div className="r4m-admin-page r4m-admin-page--categories space-y-6">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-[var(--appearance-border)] pb-4">
                <p className="text-caption text-[var(--appearance-text-muted)] max-w-2xl">
                  Manage document categories, fees, and disbursement splits.
                </p>
                {!showCategoryForm && (
                  <Button variant="primary" size="sm" onClick={() => resetCategoryForm('create')} className="shrink-0">
                    Add new category
                  </Button>
                )}
              </div>

              <section className="rounded-2xl border border-[var(--appearance-border)] bg-[var(--appearance-surface)] p-4 sm:p-5 space-y-3" aria-labelledby="category-proposals-heading">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div>
                    <h3 id="category-proposals-heading" className="text-heading font-extrabold text-[var(--appearance-text-primary)]">Finder and Agent category proposals</h3>
                    <p className="text-caption text-[var(--appearance-text-muted)]">New suggestions stay out of the live category list until reviewed. Approval opens the normal priced-category form.</p>
                  </div>
                  <Badge variant="neutral">{categoryProposals.filter((proposal: any) => proposal.status === 'pending').length} pending</Badge>
                </div>
                {categoryProposalsLoading ? (
                  <p className="text-caption text-[var(--appearance-text-muted)]">Loading proposals...</p>
                ) : !categoryProposals.some((proposal: any) => proposal.status === 'pending' || proposal.status === 'approved') ? (
                  <p className="text-caption text-[var(--appearance-text-muted)]">No pending category proposals.</p>
                ) : (
                  <div className="space-y-3">
                    {categoryProposals.filter((proposal: any) => proposal.status === 'pending' || proposal.status === 'approved').map((proposal: any) => (
                      <div key={proposal.id} className="rounded-xl border border-[var(--appearance-border)] p-3 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="font-bold text-body text-[var(--appearance-text-primary)]">{proposal.proposed_name}</p>
                          <span className="text-caption text-[var(--appearance-text-muted)]">{new Date(proposal.submitted_at).toLocaleString()}</span>
                        </div>
                        <p className="text-caption text-[var(--appearance-text-muted)]">Submitted by: {proposal.source_role === 'agent' ? 'Assigned Agent' : 'Finder'}</p>
                        {proposal.description && <p className="text-caption text-[var(--appearance-text-muted)]">{proposal.description}</p>}
                        {proposal.source_item_id && <p className="text-caption text-[var(--appearance-text-muted)]">Related report: {proposal.source_item_id}</p>}
                        {proposal.status === 'pending' ? (
                          <>
                            <label className="block text-caption font-semibold text-[var(--appearance-text-muted)]" htmlFor={`category-proposal-note-${proposal.id}`}>Review note (required for rejection)</label>
                            <textarea
                              id={`category-proposal-note-${proposal.id}`}
                              value={categoryProposalNotes[proposal.id] || ''}
                              onChange={event => setCategoryProposalNotes(current => ({ ...current, [proposal.id]: event.target.value.slice(0, 500) }))}
                              rows={2}
                              maxLength={500}
                              className="w-full rounded-xl border border-[var(--appearance-border)] bg-[var(--appearance-surface)] p-3 text-body"
                              placeholder="Optional approval note or required rejection reason"
                            />
                            <div className="flex flex-wrap gap-2">
                              <Button type="button" size="sm" variant="primary" onClick={() => handleCategoryProposalDecision(proposal, 'approved')}>Approve and set pricing</Button>
                              <Button type="button" size="sm" variant="outline" onClick={() => handleCategoryProposalDecision(proposal, 'rejected')}>Reject proposal</Button>
                            </div>
                          </>
                        ) : (
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge variant="success">Approved</Badge>
                            {adminCategories.some((category: any) =>
                              String(category.name_en || '').trim().toLowerCase().replace(/\s+/g, ' ') ===
                              String(proposal.proposed_name || '').trim().toLowerCase().replace(/\s+/g, ' ')
                            ) ? (
                              <span className="text-caption text-[var(--appearance-text-muted)]">This category is already in the live taxonomy.</span>
                            ) : (
                              <Button type="button" size="sm" variant="primary" onClick={() => openApprovedCategoryProposal(proposal)}>Create category and set pricing</Button>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {showCategoryForm ? (
                <div className="bg-[var(--appearance-surface)] border border-[var(--appearance-border)] rounded-2xl p-5 sm:p-6 md:p-8 shadow-sm space-y-6 max-w-3xl mx-auto">
                  <div className="flex justify-between items-center gap-3 border-b border-[var(--appearance-border)] pb-3">
                    <h3 className="text-heading font-extrabold text-[var(--appearance-text-primary)]">
                      {showCategoryForm === 'create' ? 'Create New Category' : `Editing Category: ${catFormId}`}
                    </h3>
                    <Button variant="ghost" size="sm" onClick={() => setShowCategoryForm(null)}>
                      Cancel
                    </Button>
                  </div>

                  {/* ============================================================
                      PHASE 16 — THE CATEGORY EDITOR IS NOW SECTIONS.
                      It previously presented every field as one undifferentiated
                      2-column grid: identity, both names, privacy, moderation and
                      six fee inputs all at the same visual weight, with the
                      save/cancel pair sitting immediately after the fee preview.
                      An admin could not see where "basic information" ended and
                      the pricing model began.

                      The editor intentionally exposes the English category name only. The legacy
                      name_sw database column is retained without a form control or request field:
                      POST initializes it to an empty string, and PUT preserves the existing stored
                      value. Fee calculations and the remaining category controls are unchanged.
                      ============================================================ */}
                  <form onSubmit={handleSaveCategory} className="space-y-8">
                    {/* SECTION 1 — BASIC CATEGORY INFORMATION */}
                    <section className="space-y-4" aria-labelledby="cat-section-basic">
                      <div className="border-b border-[var(--appearance-border)] pb-2">
                        <h4 id="cat-section-basic" className="text-heading font-extrabold text-[var(--appearance-text-primary)]">
                          Basic category information
                        </h4>
                        <p className="mt-1 text-caption text-[var(--appearance-text-muted)]">
                          How this category is identified internally and shown to customers.
                        </p>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* ID (only editable in create mode) */}
                      <Input
                        label="ID (lowercase-kebab-case)"
                        id="cat-form-id"
                        type="text"
                        value={catFormId}
                        onChange={(e) => setCatFormId(e.target.value)}
                        placeholder="e.g. driving-license"
                        className="font-mono"
                        disabled={showCategoryForm === 'edit'}
                        hint={showCategoryForm === 'create' ? 'Must be unique, letters, numbers and hyphens only.' : undefined}
                        required
                      />

                      {/* Name EN */}
                      <Input
                        label="Name (English)"
                        id="cat-form-name-en"
                        type="text"
                        value={catFormNameEn}
                        onChange={(e) => setCatFormNameEn(e.target.value)}
                        placeholder="e.g. Driving License"
                        required
                      />
                      </div>
                    </section>

                    {/* SECTION 2 — RECOGNITION & PRIVACY.
                        The two settings that decide what the PUBLIC may be told
                        about this category: how a document-number clue is masked
                        in public/social recognition posts, and whether the owner's
                        identity document is required before release. */}
                    <section className="space-y-4" aria-labelledby="cat-section-privacy">
                      <div className="border-b border-[var(--appearance-border)] pb-2">
                        <h4 id="cat-section-privacy" className="text-heading font-extrabold text-[var(--appearance-text-primary)]">
                          Recognition &amp; privacy
                        </h4>
                        <p className="mt-1 text-caption text-[var(--appearance-text-muted)]">
                          What a public post may reveal about items in this category.
                        </p>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* P14A (P14-05) — public-recognition masking style. Drives how this
                            category's document-number clue is masked in public posts (see
                            services/publicRecognition.ts). The option VALUES are the canonical
                            enum values the server validates against; only the labels differ. */}
                        <Select
                          className="md:col-span-2"
                          label="Public recognition — document-number clue style"
                          id="catFormPublicClueStyle"
                          value={catFormPublicClueStyle}
                          onChange={(e) => setCatFormPublicClueStyle(e.target.value)}
                          hint={'Applies to public/social recognition posts only. "None" never publishes a document-number clue for this category.'}
                        >
                          {PUBLIC_CLUE_STYLES.map((style) => (
                            <option key={style} value={style}>
                              {PUBLIC_CLUE_STYLE_LABELS[style] ?? style}
                            </option>
                          ))}
                        </Select>

                        {/* Sensitive document — a labelled card, not a bare 16px
                            checkbox, so the whole row is the target (≥44px) and the
                            consequence is stated in words rather than implied. */}
                        <label
                          htmlFor="catFormIsSensitive"
                          className="flex items-start gap-3 min-h-11 rounded-xl border border-[var(--appearance-border)] bg-[var(--appearance-surface)] px-3 py-2.5 cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            id="catFormIsSensitive"
                            checked={catFormIsSensitive}
                            onChange={(e) => {
                              const sensitive = e.target.checked;
                              const components = deriveCategoryFeeComponents(Number(catFormTotalFee) || 0, sensitive);
                              setCatFormIsSensitive(sensitive);
                              setCatFormBaseFee(components.base_fee);
                              setCatFormComplexityFee(components.complexity_fee);
                              setCatFormDelayFee(components.delay_fee);
                            }}
                            className="mt-0.5 h-5 w-5 shrink-0 rounded border-[var(--appearance-border)] text-[var(--appearance-primary)] cursor-pointer"
                          />
                          <span className="text-body text-[var(--appearance-text-primary)]">
                            <span className="font-bold">Sensitive document</span>
                            <span className="mt-0.5 block text-caption text-[var(--appearance-text-muted)]">
                              Requires the owner's identity proof (OCR / ID) before release.
                            </span>
                          </span>
                        </label>
                      </div>
                    </section>

                    {/* SECTION 3 — REVIEW CONTROLS.
                        Categories that must never go public without an
                        administrator looking at the item first. */}
                    <section className="space-y-4" aria-labelledby="cat-section-review">
                      <div className="border-b border-[var(--appearance-border)] pb-2">
                        <h4 id="cat-section-review" className="text-heading font-extrabold text-[var(--appearance-text-primary)]">
                          Review controls
                        </h4>
                        <p className="mt-1 text-caption text-[var(--appearance-text-muted)]">
                          Whether items in this category need an administrator's approval before they go public.
                        </p>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Elevated Review (cash, children's-property style categories) */}
                        <label
                          htmlFor="catFormElevatedReview"
                          className="flex items-start gap-3 min-h-11 rounded-xl border border-status-danger-border bg-status-danger-surface/50 px-3 py-2.5 cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            id="catFormElevatedReview"
                            checked={catFormElevatedReview}
                            onChange={(e) => setCatFormElevatedReview(e.target.checked)}
                            className="mt-0.5 h-5 w-5 shrink-0 rounded border-[var(--appearance-border)] text-status-danger cursor-pointer"
                          />
                          <span className="text-body text-[var(--appearance-text-primary)]">
                            <span className="font-bold">Elevated review</span>
                            <span className="mt-0.5 block text-caption text-[var(--appearance-text-muted)]">
                              Forces admin approval before this category's items go public.
                            </span>
                          </span>
                        </label>
                      </div>
                    </section>

                    {/* SECTION 4 — FEE CONFIGURATION.
                        Two mutually exclusive pricing models, exactly as before: a
                        flat admin-set override, or the Recovery Fee Engine. Nothing
                        about either calculation changed in this phase. */}
                    <section className="space-y-4" aria-labelledby="cat-section-fee">
                      <div className="border-b border-[var(--appearance-border)] pb-2">
                        <h4 id="cat-section-fee" className="text-heading font-extrabold text-[var(--appearance-text-primary)]">
                          Fee configuration
                        </h4>
                        <p className="mt-1 text-caption text-[var(--appearance-text-muted)]">
                          Set one customer recovery fee and, where appropriate, an Admin reference replacement value. The server applies the same pricing policy to every new item.
                        </p>
                      </div>
                      {/* ------------------------------------------------------------------
                          PRICING AUTHORITY (Issue A) — WHICH MODEL IS ACTUALLY IN CHARGE.

                          An administrator could previously edit the visible flat Total
                          Fee (e.g. KES 200 -> KES 100) while this category was in
                          RECOVERY FEE ENGINE mode. The save succeeded, the live admin
                          list showed the new price, and the next reported item still
                          locked KES 200 — because in engine mode the flat Total Fee is
                          not what prices anything. This block states the active mode in
                          words, and states what a NEW item will lock as a result, so a
                          flat price can never again be mistaken for the authoritative one.

                          These are the SAME two modes the server implements
                          (src/services/feeEngine.ts, resolveItemLockedPricing):
                            MODE 1 FLAT   -> a new item locks the flat fields verbatim
                            MODE 2 ENGINE -> a new item is priced at Base + Complexity + Delay
                          No second pricing model is introduced: the preview below is still
                          the ONE computeRecoveryFee() the server itself prices with.
                          ------------------------------------------------------------------ */}
                      <div className="rounded-2xl border border-[var(--appearance-border)] bg-[var(--appearance-surface-muted)] p-4">
                        <p className="text-caption font-extrabold uppercase tracking-wider text-[var(--appearance-text-muted)]">Unified pricing policy</p>
                        <p className="mt-1 text-body font-bold text-[var(--appearance-text-primary)]">One customer fee. Automatic 33% / 25% / 42% allocation.</p>
                        <p className="mt-1 text-caption text-[var(--appearance-text-muted)]">The server calculates all payout amounts. These platform-wide percentages cannot be overridden per category. Existing item and claim prices remain locked.</p>
                      </div>

                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        <div className="rounded-xl border border-[var(--appearance-border)] bg-[var(--appearance-surface)] p-4">
                          <Input
                            label="Customer recovery fee (KES)"
                            id="cat-form-total-fee"
                            type="number"
                            step="0.01"
                            min="1"
                            value={catFormTotalFee}
                            onChange={(e) => {
                              const amount = Math.max(0, Number(e.target.value) || 0);
                              const components = deriveCategoryFeeComponents(amount, catFormIsSensitive);
                              const split = calculateCategoryPayoutSplit(amount);
                              setCatFormTotalFee(amount);
                              setCatFormBaseFee(components.base_fee);
                              setCatFormComplexityFee(components.complexity_fee);
                              setCatFormDelayFee(components.delay_fee);
                              setCatFormFinderShare(split.finderShare);
                              setCatFormAgentShare(split.agentShare);
                              setCatFormPlatformShare(split.platformShare);
                            }}
                            required
                            hint="Enter one amount. The three payout amounts are calculated automatically."
                          />
                          <p className="mt-3 text-caption text-[var(--appearance-text-muted)]">The amount is internally allocated to coordination, verification complexity and processing effort. There is no per-day delay surcharge.</p>
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          <div className="rounded-xl border border-[var(--appearance-border)] bg-[var(--appearance-surface)] p-3">
                            <p className="text-caption text-[var(--appearance-text-muted)]">Finder · 33%</p>
                            <p className="mt-1 text-heading font-extrabold text-[var(--appearance-text-primary)]">{kes(enginePreview.finderAmount)}</p>
                          </div>
                          <div className="rounded-xl border border-[var(--appearance-border)] bg-[var(--appearance-surface)] p-3">
                            <p className="text-caption text-[var(--appearance-text-muted)]">Agent · 25%</p>
                            <p className="mt-1 text-heading font-extrabold text-[var(--appearance-text-primary)]">{kes(enginePreview.agentAmount)}</p>
                          </div>
                          <div className="rounded-xl border border-[var(--appearance-border)] bg-[var(--appearance-surface)] p-3">
                            <p className="text-caption text-[var(--appearance-text-muted)]">Platform · 42%</p>
                            <p className="mt-1 text-heading font-extrabold text-[var(--appearance-text-primary)]">{kes(enginePreview.platformAmount)}</p>
                          </div>
                        </div>
                      </div>

                    {/* The server derives the fee components and fixed payout shares
                        from the one customer fee. The Admin-owned replacement-value
                        reference and selected ceiling are included in the live preview. */}
                    <div className="border rounded-xl p-4 space-y-3 border-[var(--appearance-border)] bg-[var(--appearance-surface-muted)]">
                      <p className="text-caption font-extrabold text-[var(--appearance-text-muted)] uppercase tracking-wider">
                        Recovery Fee Engine Config
                      </p>
                      <p className="text-caption text-[var(--appearance-text-muted)] leading-tight">
                        rawFee = Base + Complexity + Processing Allowance. If an Admin reference replacement value is configured, the fee is capped at 10% of that value. Finder estimates never control the price.
                      </p>
                      <div className="grid grid-cols-3 gap-3">
                        <Input
                          label="Base Fee (KES)"
                          id="cat-form-base-fee"
                          type="number" step="0.01" min="0"
                          value={catFormBaseFee}
                          onChange={(e) => setCatFormBaseFee(parseFloat(e.target.value) || 0)}
                          disabled
                        />
                        <Input
                          label="Complexity Fee (KES)"
                          id="cat-form-complexity-fee"
                          type="number" step="0.01" min="0"
                          value={catFormComplexityFee}
                          onChange={(e) => setCatFormComplexityFee(parseFloat(e.target.value) || 0)}
                          disabled
                        />
                        <Input
                          label="Processing Allowance (KES)"
                          id="cat-form-delay-fee"
                          type="number" step="0.01" min="0"
                          value={catFormDelayFee}
                          onChange={(e) => setCatFormDelayFee(parseFloat(e.target.value) || 0)}
                          disabled
                        />
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <Input
                          label="Recovery fee ceiling"
                          id="cat-form-ceiling-pct"
                          type="number"
                          value={catFormCeilingPercent}
                          onChange={(e) => setCatFormCeilingPercent(Math.max(0, Math.min(100, Number(e.target.value) || 0)))}
                          hint="Starting default is 10%. Admin may adjust this ceiling for the category."
                        />
                        <Input
                          label="Admin reference replacement value (KES)"
                          id="cat-form-replacement-value"
                          type="number"
                          step="0.01"
                          min="0"
                          value={catFormReplacementValueReference}
                          onChange={(e) => setCatFormReplacementValueReference(Math.max(0, Number(e.target.value) || 0))}
                          hint="Optional category reference value. If entered, the new-item fee is capped at 10% of this amount. Finder estimates are not used."
                        />
                      </div>
                      <div className="rounded-xl border border-[var(--appearance-border)] bg-[var(--appearance-surface)] p-3">
                        <p className="text-caption font-extrabold text-[var(--appearance-text-muted)] uppercase tracking-wider">Fixed payout policy</p>
                        <p className="mt-1 text-body font-bold text-[var(--appearance-text-primary)]">Finder 33% · Agent 25% · Platform 42%</p>
                        <p className="mt-1 text-caption text-[var(--appearance-text-muted)]">This allocation is enforced by the server and cannot be edited on a category-by-category basis. IntaSend disbursement fees remain a platform expense.</p>
                      </div>

                      {/* PART C — THE CALCULATED SPLIT.
                          The admin enters the amount and the percentages; this
                          shows what those percentages actually pay out. Computed
                          by the SAME `computeRecoveryFee()` the server prices a
                          real claim with, so the preview cannot drift from the
                          authoritative calculation. The platform share is the
                          engine's RESIDUAL, so the three rows always reconcile
                          to the claim fee. */}
                      <div className="rounded-xl border border-[var(--appearance-border)] bg-[var(--appearance-surface)] p-3 space-y-2">
                        {catFormAmountEntered ? (
                        <>
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span className="text-caption font-extrabold text-[var(--appearance-text-muted)] uppercase tracking-wider">
                            Calculated split
                          </span>
                          <span className="text-caption text-[var(--appearance-text-muted)]">
                            Claim fee{' '}
                            <span className="font-extrabold text-[var(--appearance-text-primary)]">{kes(enginePreview.totalFee)}</span>
                          </span>
                        </div>

                        <table className="w-full text-caption">
                          <thead>
                            <tr className="text-[var(--appearance-text-muted)] uppercase tracking-wider">
                              <th scope="col" className="text-left font-extrabold py-1">Share</th>
                              <th scope="col" className="text-right font-extrabold py-1">Rate</th>
                              <th scope="col" className="text-right font-extrabold py-1">Amount</th>
                            </tr>
                          </thead>
                          <tbody className="text-[var(--appearance-text-primary)]">
                            <tr className="border-t border-[var(--appearance-border)]">
                              <th scope="row" className="text-left font-semibold py-1">Finder</th>
                              <td className="text-right py-1">{Number(catFormFinderPct) || 0}%</td>
                              <td className="text-right py-1 font-bold">{kes(enginePreview.finderAmount)}</td>
                            </tr>
                            <tr className="border-t border-[var(--appearance-border)]">
                              <th scope="row" className="text-left font-semibold py-1">Agent</th>
                              <td className="text-right py-1">{Number(catFormAgentPct) || 0}%</td>
                              <td className="text-right py-1 font-bold">{kes(enginePreview.agentAmount)}</td>
                            </tr>
                            <tr className="border-t border-[var(--appearance-border)]">
                              <th scope="row" className="text-left font-semibold py-1">Platform</th>
                              <td className="text-right py-1">{Number(catFormPlatformPct) || 0}%</td>
                              <td className="text-right py-1 font-bold">{kes(enginePreview.platformAmount)}</td>
                            </tr>
                          </tbody>
                          <tfoot>
                            <tr className="border-t border-[var(--appearance-border)] text-[var(--appearance-text-primary)]">
                              <th scope="row" className="text-left font-extrabold py-1">Total</th>
                              <td />
                              <td className="text-right py-1 font-extrabold">{kes(enginePreviewSplitTotal)}</td>
                            </tr>
                          </tfoot>
                        </table>

                        {enginePreview.finderCapApplied && (
                          <p className="text-caption font-bold text-status-warning bg-status-warning-surface border border-status-warning-border rounded-lg px-2 py-1">
                            Finder reward cap applied — the finder share was trimmed to the cap and the platform share absorbed the difference.
                          </p>
                        )}
                        {enginePreviewSplitTotal !== enginePreview.totalFee && (
                          <p className="text-caption font-bold text-status-danger">
                            The three shares do not reconcile to the claim fee — check the configured percentages before saving.
                          </p>
                        )}
                        <p className="text-caption text-[var(--appearance-text-muted)] leading-tight">
                          Preview uses the Admin-owned replacement-value reference when one is configured. Otherwise it prices at Base + Complexity + Processing Allowance. Finder estimates do not control pricing. The server recomputes the split and locks the amount at Agent approval.
                        </p>
                        </>
                        ) : (
                          <p className="text-caption text-[var(--appearance-text-muted)] leading-tight">
                            Enter a customer recovery fee above to see the calculated split.
                          </p>
                        )}
                      </div>
                    </div>

                    </section>

                    {/* SECTION 5 — ACTIONS.
                        Save is the ONLY submit control in this form (see
                        adminConsoleSectionChrome.test.ts) and Cancel is a real
                        button rather than a link — nothing about the handler,
                        the payload or the disabled rule (`splitsMatch`) moved. */}
                    <section className="space-y-3 border-t border-[var(--appearance-border)] pt-4" aria-labelledby="cat-section-actions">
                      <div>
                        <h4 id="cat-section-actions" className="text-heading font-extrabold text-[var(--appearance-text-primary)]">
                          Actions
                        </h4>
                        <p className="mt-1 text-caption text-[var(--appearance-text-muted)]">
                          Saving writes this category immediately and is recorded against your admin session.
                        </p>
                      </div>
                      <div className="flex flex-col sm:flex-row gap-2">
                      <Button
                        type="submit"
                        variant="primary"
                        disabled={Number(catFormTotalFee) <= 0}
                        loading={catSaving}
                        className="sm:flex-1"
                      >
                        <span>{'Save Category'}</span>
                        <ArrowRight size={ICON_SIZE.ui} aria-hidden="true" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={() => setShowCategoryForm(null)}
                      >
                        Cancel
                      </Button>
                      </div>
                    </section>
                  </form>
                </div>
              ) : (
                <div className="bg-[var(--appearance-surface)] border border-[var(--appearance-border)] rounded-2xl overflow-hidden shadow-sm">
                  {adminCategoriesLoading ? (
                    <div className="flex flex-col items-center justify-center py-12 space-y-2">
                      <Loader2
                        className="animate-spin text-[var(--appearance-primary)]"
                        size={ICON_SIZE.feature}
                        aria-hidden="true"
                      />
                      <p className="text-[var(--appearance-text-muted)] text-caption font-bold uppercase tracking-wider">Loading categories...</p>
                    </div>
                  ) : adminCategories.length === 0 ? (
                    <div className="p-4">
                      <EmptyState icon={Package} title="No categories found on the server." />
                    </div>
                  ) : (
                    <div className="r4m-scroll-x font-sans" role="region" aria-label={'Category pricing table'} tabIndex={0}>
                      <table className="w-full text-left border-collapse text-caption">
                        <thead>
                          <tr className="bg-[var(--appearance-surface-muted)] border-b border-[var(--appearance-border)] text-[var(--appearance-text-muted)] uppercase tracking-wider font-extrabold text-caption">
                            <th className="py-3.5 px-4 font-bold">ID</th>
                            <th className="py-3.5 px-4 font-bold">Name (English)</th>
                            <th className="py-3.5 px-4 text-right font-bold">New Item Fee</th>
                            <th className="py-3.5 px-4 text-right font-bold">Finder Share</th>
                            <th className="py-3.5 px-4 text-right font-bold">Agent Share</th>
                            <th className="py-3.5 px-4 text-right font-bold">Platform Share</th>
                            <th className="py-3.5 px-4 text-center font-bold">Sensitive</th>
                            <th className="py-3.5 px-4 text-center font-bold">Items Count</th>
                            <th className="py-3.5 px-4 text-center font-bold">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--appearance-border)] font-sans">
                          {adminCategories.map((cat) => (
                            <tr key={cat.id} className="hover:bg-[var(--appearance-surface-muted)]/50 transition">
                              <td className="py-3 px-4 font-mono font-bold text-[var(--appearance-text-primary)]">{cat.id}</td>
                              <td className="py-3 px-4">
                                <div className="flex items-center flex-wrap gap-1.5">
                                  <p className="font-extrabold text-[var(--appearance-text-primary)]">{cat.name_en}</p>
                                  {cat.is_admin_modified && (
                                    <Badge variant="warning">Customized</Badge>
                                  )}
                                  {/* CAT-04 — an administrator must be able to IDENTIFY a
                                      deactivated category at a glance. */}
                                  {!cat.is_active && (
                                    <Badge variant="neutral">{'Inactive'}</Badge>
                                  )}
                                </div>
                              </td>
                              <td className="py-3 px-4 text-right font-bold text-[var(--appearance-text-primary)]">KES {resolveItemLockedPricing(cat, null).totalFee}</td>
                              <td className="py-3 px-4 text-right text-[var(--appearance-text-muted)]">KES {resolveItemLockedPricing(cat, null).finderShare}</td>
                              <td className="py-3 px-4 text-right text-[var(--appearance-text-muted)]">KES {resolveItemLockedPricing(cat, null).agentShare}</td>
                              <td className="py-3 px-4 text-right text-[var(--appearance-text-muted)]">KES {resolveItemLockedPricing(cat, null).platformShare}</td>
                              <td className="py-3 px-4 text-center">
                                <Badge variant={cat.is_sensitive_document ? 'danger' : 'neutral'}>
                                  {cat.is_sensitive_document ? 'Yes' : 'No'}
                                </Badge>
                              </td>
                              <td className="py-3 px-4 text-center">
                                <Badge variant={cat.item_count > 0 ? 'success' : 'neutral'}>
                                  {cat.item_count} items
                                </Badge>
                              </td>
                              <td className="py-3 px-4 whitespace-nowrap">
                                <div className="flex items-center justify-center gap-1.5">
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => resetCategoryForm('edit', cat)}
                                  >
                                    Edit
                                  </Button>
                                  {/* CAT-06 — the lifecycle action depends on the kind of
                                      category. A canonical seeded category can never be
                                      physically deleted (the server refuses it with a 409),
                                      so the console offers the action that is actually
                                      legal for it: deactivate/reactivate. A custom
                                      category keeps the existing delete, still guarded by
                                      the server's reference check. */}
                                  {cat.is_canonical ? (
                                    <Button
                                      variant={cat.is_active ? 'outline' : 'primary'}
                                      size="sm"
                                      disabled={catSaving}
                                      onClick={() => handleToggleCategoryActive(cat.id, cat.name_en, !cat.is_active)}
                                      title={cat.is_active
                                        ? 'Canonical category — it can be deactivated but never deleted. Deactivating keeps every existing record valid while removing it from all new-report selectors.'
                                        : 'Reactivate this canonical category so it can be chosen for new reports again.'}
                                    >
                                      {cat.is_active ? 'Deactivate' : 'Reactivate'}
                                    </Button>
                                  ) : (
                                    <Button
                                      variant="danger"
                                      size="sm"
                                      disabled={cat.item_count > 0}
                                      onClick={() => handleDeleteCategory(cat.id, cat.name_en)}
                                      title={cat.item_count > 0 ? `Cannot delete category because ${cat.item_count} item(s) are currently categorized under it.` : 'Delete Category'}
                                    >
                                      Delete
                                    </Button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {activeTab === 'strikes' && (
            <div className="r4m-admin-page r4m-admin-page--strikes space-y-6">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <p className="text-caption text-[var(--appearance-text-muted)] max-w-2xl">
                  Manage users who failed to pay within the 24-hour claim payment window.
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  loading={paymentStrikesLoading}
                  onClick={fetchPaymentStrikes}
                  className="shrink-0"
                >
                  {!paymentStrikesLoading && <RefreshCw size={ICON_SIZE.metadata} aria-hidden="true" />}
                  <span>Reload list</span>
                </Button>
              </div>

              <div className="bg-[var(--appearance-surface)] border border-[var(--appearance-border)] rounded-2xl overflow-hidden shadow-sm">
                {paymentStrikesLoading ? (
                  <div className="flex flex-col items-center justify-center py-12 space-y-2">
                    <Loader2
                      className="animate-spin text-[var(--appearance-primary)]"
                      size={ICON_SIZE.feature}
                      aria-hidden="true"
                    />
                    <p className="text-[var(--appearance-text-muted)] text-caption font-bold uppercase tracking-wider">Loading strikes...</p>
                  </div>
                ) : paymentStrikes.length === 0 ? (
                  <div className="p-4">
                    <EmptyState icon={ShieldCheck} title="No active payment strikes recorded on the platform." />
                  </div>
                ) : (
                  <div className="r4m-scroll-x font-sans" role="region" aria-label={'Payment strikes table'} tabIndex={0}>
                    <table className="w-full text-left border-collapse text-caption">
                      <thead>
                        <tr className="bg-[var(--appearance-surface-muted)] border-b border-[var(--appearance-border)] text-[var(--appearance-text-muted)] uppercase tracking-wider font-extrabold text-caption">
                          <th className="py-3.5 px-4 font-bold">User Phone Number</th>
                          <th className="py-3.5 px-4 text-center font-bold">Active Strikes Count</th>
                          <th className="py-3.5 px-4 text-center font-bold">Status Limit</th>
                          <th className="py-3.5 px-4 text-center font-bold">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--appearance-border)] font-sans">
                        {paymentStrikes.map((strike) => (
                          <tr key={strike.phone} className="hover:bg-[var(--appearance-surface-muted)]/50 transition">
                            <td className="py-3.5 px-4 font-mono font-bold text-[var(--appearance-text-primary)]">{strike.phone}</td>
                            <td className="py-3.5 px-4 text-center">
                              {/* The 3-strike escalation thresholds are unchanged
                                  (>=3 blocked, >=2 escalated); only the palette
                                  moved to the shared semantic status variants. */}
                              <Badge
                                variant={
                                  strike.count >= 3 ? 'danger' :
                                    strike.count >= 2 ? 'warning' : 'neutral'
                                }
                              >
                                {strike.count} Strike(s)
                              </Badge>
                            </td>
                            <td className="py-3.5 px-4 text-center">
                              {strike.count >= 3 ? (
                                <Badge variant="danger">Blocked from claims</Badge>
                              ) : strike.count > 0 ? (
                                <Badge variant="warning">Warning active</Badge>
                              ) : (
                                <Badge variant="neutral">Clear</Badge>
                              )}
                            </td>
                            <td className="py-3.5 px-4 text-center whitespace-nowrap">
                              <Button
                                variant="secondary"
                                size="sm"
                                loading={adminActionProcessing}
                                onClick={() => handleClearStrikes(strike.phone)}
                              >
                                <span>Clear Strikes</span>
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}
          {/* ====================================================================
              PROGRAMME 1 — SECTION: PAYOUT INTEGRITY (WS1 / WS2 / WS5)
              ====================================================================
              Two questions this console could not answer, from ONE payload it
              already holds (the dashboard's agent rows — no new request):
                * CAN THIS HUB BE PAID AT ALL? The launch policy refuses a payout
                  whose stored destination is a Till, a Paybill, a Pochi la Biashara
                  number or a free-form value, or whose method is not Personal
                  M-Pesa. The verdict shown is the server's own `payout_eligibility`
                  object, built by the settlement executor's own resolver, so this
                  screen cannot disagree with the refusal that actually happens.
                * WHAT IS STILL OWED? `pending_earnings` is money recorded as owed
                  and not yet paid out. Its NULL is a real state — at least one row
                  carried an amount this build cannot read — and is stated in words,
                  never as 0.
              READ-ONLY BY CONSTRUCTION: this build provides no control that corrects
              a hub's destination or method (no database edit, no correction endpoint),
              and retrying a refused payout does not correct it — the same stored value
              is refused again. The rows below can re-READ a list and nothing else. */}
          {/* Read-only payment-provider callback diagnostics. No replay or
              financial actions, and no control that could become one.

              STEP 7 (GROUP H - item 6): this block used to sit AFTER the console
              shell and its content column closed, so the board painted full-bleed
              under the sidebar - a ~650px empty band between the page header and
              the table, and a 1344px card where the drawing puts the board in the
              content column. It is declared here, at the same nesting level as
              every other ported section; the tab condition still guarantees that
              exactly one section renders. */}
          {activeTab === 'webhook_deliveries' && (
            <div className="r4m-admin-page r4m-admin-page--webhook_deliveries space-y-6">
              <AdminWebhookDeliveriesPanel token={token} />
            </div>
          )}

          {activeTab === 'payouts' && (
            <div className="r4m-admin-page r4m-admin-page--payouts space-y-6">
              {/* F6 — FRESHNESS OF THE VERDICTS ON THIS SCREEN. Every verdict below is
                  read out of the dashboard payload in hand, so its age is the
                  payload's age. A reading whose refresh FAILED stays on screen (an
                  operator mid-read must not lose the figures) but is labelled as
                  older, never as fresh; and when the reading's age cannot be
                  established that is said too, rather than a timestamp being implied.
                  No new request and no polling: the only refresh control is the
                  Overview's existing one, which re-reads the same payload. */}
              {!dashboardData ? (
                <p className="text-caption text-[var(--appearance-text-muted)]">
                  {'Waiting for the first dashboard reading — no hub verdict is available yet. The age of every verdict below is unknown until it arrives.'}
                </p>
              ) : (
                <p className="text-caption text-[var(--appearance-text-muted)]" aria-live="polite">
                  {dashboardLoadedAt
                    ? `Verdicts read from the dashboard at ${new Date(dashboardLoadedAt).toLocaleTimeString()}${dashboardStale ? ' — the latest refresh failed, so these are an older reading and may be out of date' : ''}.`
                    : 'These verdicts come from the last dashboard reading, whose time was not recorded. Treat their age as unknown rather than as current.'}
                </p>
              )}

              {/* STEP 7 (GROUP H - item 5) — THE DRAWN PAYOUT BOARD. The KPI strip,
                  filter card, hub table, hub aside and the two statements under it are
                  one contained surface now (`admin/payouts/PayoutIntegrityWorkspace`),
                  the way the Claims, Ledger and Disputes slices are. The board owns the
                  view state an operator drives (filters, page, open hub) and nothing
                  else: it issues no request, and the hub rows and their verdicts are
                  still the ones this dashboard payload already returned.

                  The launch-policy wording is unchanged; it is passed in below rather
                  than drawn in its own card, so it sits directly under the table it
                  describes. The two OTHER queues the drawing mixes into this board keep
                  the panels they already have, below, with their own guards - payout
                  reconciliation behind its disclosure, destination changes in their own
                  panel. */}
              <PayoutIntegrityWorkspace
                rows={payoutIntegrityRows}
                source={payoutIntegritySource}
                summary={payoutIntegritySummary}
                sentence={payoutIntegritySentence}
                policyNote={payoutPolicyNote}
                unresolvedPayoutsCount={dashboardData?.stats?.unresolvedPayoutsCount}
                regionLabel={'Payout eligibility by hub'}
              />

              {/* PHASE 2 — the admin workflow for agent payout destination changes.
                  It sits in Payout Integrity because it changes where an agent is paid.
                  Every mutation is server-authorized and password-re-authenticated
                  where the route requires it; this panel only renders and calls. */}
              <AgentPayoutDestinationChangesPanel
                token={token}
                currentAdministrator={adminIdentity.username}
              />

              <div className="bg-[var(--appearance-surface)] border border-[var(--appearance-border)] rounded-panel shadow-raised p-4 sm:p-6 space-y-3">
                <h3 className="font-extrabold text-caption text-[var(--appearance-text-muted)] uppercase tracking-widest">
                  {'Unresolved payouts'}
                </h3>
                <p className="text-body text-[var(--appearance-text-muted)]">
                  {'Rows whose provider outcome is not confirmed complete and which are never resubmitted automatically. Verify each row with the provider before any manual action.'}
                </p>
                <Button
                  variant="secondary"
                  size="sm"
                  className="w-full sm:w-auto"
                  aria-expanded={payoutReconciliationOpen}
                  aria-controls={PAYOUT_RECONCILIATION_PANEL_ID}
                  onClick={() => setPayoutReconciliationOpen((open) => !open)}
                >
                  {payoutReconciliationOpen
                    ? ('Hide unresolved payout rows')
                    : ('View unresolved payout rows')}
                </Button>
                {payoutReconciliationOpen && (
                  <PayoutReconciliationPanel token={token} />
                )}
              </div>
            </div>
          )}

          {/* STEP 10 (GROUP H - item 9) — THE STRANDED-ITEM QUEUE.
              Items still assigned to a hub the platform will not hand work to, with
              the ONE release this console may perform. The classification and the
              releasability verdict are the SERVER's (GET /api/admin/stranded-items);
              the release is the pre-existing audited POST /api/admin/items/:id/unassign,
              one item at a time, with a reason. The section owns its own read, its own
              confirmation dialog and its own re-read after any attempt, so this file
              still fetches nothing new and decides nothing about custody.

              It is mounted HERE, inside `r4m-admin-content-column`, so the drawn board
              lands in the drawn content column beside the nav instead of below the
              whole console. */}
          {activeTab === 'stranded_items' && (
            <div className="r4m-admin-page r4m-admin-page--stranded_items space-y-6">
              <StrandedItemsQueueSection token={token} />
            </div>
          )}

          {/* STEP 13 (GROUP H - item 12) — THE NOTIFICATION OUTBOX BOARD.
              The drawn artboard (reference/jsx/AdminOps--outbox.tsx) is a board
              inside the console's content column: KPI strip, filter card, one table
              card and the panel beside it. This section used to mount BELOW the whole
              console - outside `r4m-admin-content-column` - so its board painted the
              full page width instead of the drawn 1052px column; that is the same
              defect STEP 10 moved `stranded_items` out of. It is mounted HERE now.

              Nothing else changed. The panel still owns its own bounded read
              (GET /api/admin/notifications), its server filters, its client-side
              narrowing, its confirmation dialog, its duplicate-submit guard and its
              re-read after any attempt: this file fetches nothing new and decides
              nothing about a notification. Mounting it reads, and only reads. */}
          {activeTab === 'notifications' && (
            <div className="r4m-admin-page r4m-admin-page--notifications space-y-6">
              <NotificationOutboxPanel token={token} />
            </div>
          )}


          </div>
          </div>
        </div>
      )}

      {/* P1-01 — refund reconciliation confirmation (shared ui/Modal).
          Replaces the two browser-native window.confirm() calls. Focus is
          trapped, Escape cancels, and the confirm button is disabled while the
          request is in flight so the financial action cannot be double-fired. */}
      <Modal
        open={refundConfirm !== null}
        onClose={() => {
          if (!refundConfirmBusy) setRefundConfirm(null);
        }}
        title={
          refundConfirm?.kind === 'revert'
            ? 'Confirm refund NOT executed'
            : 'Confirm refund executed'
        }
        closeLabel={'Close'}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={() => setRefundConfirm(null)} disabled={refundConfirmBusy}>
              {'Cancel'}
            </Button>
            <Button
              variant={refundConfirm?.kind === 'revert' ? 'danger' : 'primary'}
              size="sm"
              loading={refundConfirmBusy}
              loadingLabel={'Saving…'}
              onClick={confirmRefundOutcome}
            >
              {refundConfirm?.kind === 'revert'
                ? 'Confirm not executed'
                : 'Confirm executed'}
            </Button>
          </div>
        }
      >
        <div className="space-y-3">
          <p className="text-[var(--appearance-text-secondary)]">
            {refundConfirm?.kind === 'revert'
              ? 'Have you verified directly with the payment provider (IntaSend) that this refund was NOT sent? Confirming rejects the losing claim and flags the money it was holding for a manual refund. It will NOT send any money.'
              : 'Have you verified directly with the payment provider (IntaSend) that this refund actually reached the claimant? Confirming records the claim as refunded and closes it. It will NOT send any money.'}
          </p>
          <p className="font-mono text-caption text-[var(--appearance-text-muted)]">
            {'Claim: '}{refundConfirm?.claimId}
          </p>
          {/* Authoritative server failure stays inside the dialog, so a rejected
              action is never mistaken for a completed one. */}
          {dataError && (
            <p role="alert" className="rounded-lg border border-[var(--appearance-danger)] bg-[var(--appearance-surface-muted)] px-3 py-2 text-caption font-semibold text-[var(--appearance-danger)]">
              {dataError}
            </p>
          )}
        </div>
      </Modal>

      {/* UX-15E — the item-review reason step (shared ui/Modal).
          Opened by the same three controls as before. Cancel / Escape / scrim
          click close it with no request, no mutation and no state transition; a
          blank or whitespace-only reason for flag-stolen / legal-hold is rejected
          IN PLACE with the original 'A reason is required.' message and never
          calls handleItemReviewStatusChange; clear-hold stays optional; and the
          submitted reason is trimmed before it reaches the mutation. */}
      <Modal
        open={itemReviewPrompt !== null}
        onClose={closeItemReviewPrompt}
        title={itemReviewPrompt?.promptLabel ?? ''}
        closeLabel={'Close'}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={closeItemReviewPrompt}>
              {'Cancel'}
            </Button>
            <Button
              variant={itemReviewPrompt?.action === 'legal-hold' || itemReviewPrompt?.action === 'withdraw' ? 'danger' : 'primary'}
              size="sm"
              onClick={confirmItemReviewStatusChange}
            >
              {itemReviewPrompt?.action === 'clear-hold'
                ? ('Clear hold')
                : itemReviewPrompt?.action === 'legal-hold'
                  ? ('Place Legal Hold')
                  : itemReviewPrompt?.action === 'withdraw'
                    ? ('Remove listing')
                    : itemReviewPrompt?.action === 'archive'
                      ? ('Archive from active workspace')
                      : itemReviewPrompt?.action === 'restore'
                        ? ('Restore to Admin')
                        : ('Flag Suspected Stolen')}
            </Button>
          </div>
        }
      >
        <div className="space-y-3">
          {itemReviewReasonError && <Banner kind="error">{itemReviewReasonError}</Banner>}
          <Textarea
            label={'Reason (recorded in the audit log)'}
            id="item-review-reason"
            rows={3}
            value={itemReviewReason}
            onChange={(e) => {
              setItemReviewReason(e.target.value);
              if (itemReviewReasonError) setItemReviewReasonError('');
            }}
            required={itemReviewPrompt?.action !== 'clear-hold'}
            hint={itemReviewPrompt?.action === 'clear-hold'
              ? ('Optional — clearing a hold only restores claimability.')
              : itemReviewPrompt?.action === 'withdraw'
                ? ('Required — public listing will be hidden. Custody, claims and financial history are preserved.')
                : ('Required — recorded against your administrator session.')}
          />
        </div>
      </Modal>

      {/* UX-15F — the agent-warning reason step (shared ui/Modal).
          Opened by the SAME "Issue Warning" control as before, which now records
          the target instead of calling a browser prompt. Cancel / Escape / scrim
          click close it with no request, no mutation and no console state change.
          A missing or whitespace-only reason is rejected IN PLACE with the shared
          Banner (the old prompt issued no warning for one either) and never calls
          handleWarnAgent; on a valid reason the dialog closes and the UNTRIMMED
          reason reaches the unchanged mutation. */}
      <Modal
        open={agentWarnPrompt !== null}
        onClose={closeAgentWarnDialog}
        title={'Issue agent warning'}
        closeLabel={'Close'}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={closeAgentWarnDialog}>
              {'Cancel'}
            </Button>
            <Button variant="danger" size="sm" onClick={confirmAgentWarn}>
              {'Issue Warning'}
            </Button>
          </div>
        }
      >
        <div className="space-y-3">
          {agentWarnReasonError && <Banner kind="error">{agentWarnReasonError}</Banner>}
          <p className="text-[var(--appearance-text-secondary)]">
            {'This issues an official warning against this agent. The reason you give is recorded in the platform audit log against your administrator session.'}
          </p>
          <Textarea
            label={'Reason (recorded in the audit log)'}
            id="agent-warn-reason"
            rows={3}
            value={agentWarnReason}
            onChange={(e) => {
              setAgentWarnReason(e.target.value);
              if (agentWarnReasonError) setAgentWarnReasonError('');
            }}
            required
            hint={'Required — a warning is never recorded without one.'}
          />
        </div>
      </Modal>

      {/* ====================================================================
          PROGRAMME 1 — SECTION: AUDIT LOG (WS4)
          ====================================================================
          The bounded, newest-first read of the administrative trail: who acted,
          which action code was recorded, and when. READ-ONLY — the client it
          uses exposes GET only and the table renders no control.

          MISSING IS NEVER EMPTY: a failed read keeps the last window that was
          read and says it may be out of date; a FIRST read that failed shows the
          error and no empty statement, because "no audit entries" would be a
          claim this console did not earn. */}
      {/* Publication Activity is a dedicated operational workspace. The global
          publishing pause remains in the console shell; queue review, approvals,
          history, edits, takedowns and reconciliation live only on this page. */}
      {activeTab === 'social' && (
        <div className="r4m-admin-page r4m-admin-page--social space-y-6">
          <SocialPublicationMonitor token={token} />
        </div>
      )}

      {activeTab === 'audit' && (
        <div className="r4m-admin-page r4m-admin-page--audit space-y-6">
          <AuditLogPanel token={token} />
        </div>
      )}

      {/* ====================================================================
          STAGE 3C — SECTION: NOTIFICATION OUTBOX (BATCH A2 / N9)
          ====================================================================
          The existing panel, mounted behind the section id the registry already
          carried. It is NOT re-implemented here: `NotificationOutboxPanel` owns
          its own bounded read (GET /api/admin/notifications), its status / event
          / channel filters, its client-side paging over the window the server
          returned, its loading / empty / stale-error states, its confirmation
          dialog and its re-read after any attempt.

          MOUNTING SENDS NOTHING. A retry is a real provider operation, so it
          exists only behind that confirmation step and only for a row the server
          itself marked retryable; the payment, handover or claim action behind a
          message is never replayed. Opening this section performs exactly one
          read, and leaving it aborts that read.

          ONE guarded block, like every other section: selecting another
          destination unmounts this view, so no notification record and no retry
          control can remain on screen under a section that does not own it. */}
      {/* The outbox section itself now mounts INSIDE `r4m-admin-content-column`
          (STEP 13, Group H item 12 - see the mount beside `stranded_items`), so the
          drawn board lands in the drawn column instead of below the whole console.
          The guarantees described above are unchanged. */}

      {/* STEP 10 (GROUP H - item 9) — THE STRANDED-ITEM QUEUE MOVED.
          This block used to sit here, as a sibling of the console's content column,
          which is why the board painted 1344px wide at x=48 instead of inside the
          drawn 1052px column beside the nav. It is now mounted inside that column
          (`r4m-admin-content-column`), immediately before its closing tag, so the
          drawn board lands where the drawing puts it. Nothing else about the
          section changed: it still owns its own read, its own confirmation dialog
          and its own re-read after any attempt, and this file still fetches nothing
          new and decides nothing about custody.
          Recorded in docs/design-parity-baseline-group-h.md (STEP 10). */}


      {/* Security & Access: account 2FA and one-time administrator provisioning. */}
      {activeTab === 'security' && (
        <div className="r4m-admin-page r4m-admin-page--security space-y-6">
                        {/* Admin 2FA / Security */}
                        <div className="bg-[var(--appearance-surface)] border border-[var(--appearance-border)] rounded-2xl p-6 shadow-sm space-y-4">
                          <div className="flex items-center justify-between gap-3">
                            <h3 className="font-extrabold text-caption text-[var(--appearance-text-muted)] uppercase tracking-widest flex items-center gap-2">
                              <ShieldCheck size={ICON_SIZE.ui} aria-hidden="true" />
                              {'Two-factor authentication (2FA)'}
                            </h3>
                            <Badge variant={adminTotpEnabled ? 'success' : 'neutral'}>
                              {adminTotpEnabled ? ('Enabled') : ('Not enabled')}
                            </Badge>
                          </div>
          
                          {twoFaError && <Banner kind="error">{twoFaError}</Banner>}
                          {twoFaMessage && <Banner kind="success">{twoFaMessage}</Banner>}
          
                          {/* Idle state — nothing staged and no codes awaiting
                              acknowledgement. This is also where the two entry points
                              (enable, or re-enroll) and the disable control live. */}
                          {!twoFaSetupData && !twoFaRecoveryCodes && !twoFaShowEnrollForm && (
                            <div className="space-y-3">
                              <p className="text-body text-[var(--appearance-text-muted)]">
                                {adminTotpEnabled
                                  ? ('Your administrator account is protected by an authenticator app. You can configure a replacement authenticator at any time — the current one keeps working until the new one is confirmed.')
                                  : ('This admin account does not have 2FA enabled. Given this account controls dispute resolution, agent approval, and the full financial ledger, we strongly recommend enabling it.')}
                              </p>
          
                              {!twoFaShowDisableForm && (
                                <div className="flex flex-wrap items-center gap-4">
                                  {adminTotpEnabled ? (
                                    <>
                                      <Button type="button" variant="secondary" onClick={openTwoFaEnrollForm}>
                                        {'Re-enroll authenticator'}
                                      </Button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setTwoFaError('');
                                          setTwoFaMessage('');
                                          setTwoFaShowDisableForm(true);
                                        }}
                                        className="self-start text-caption font-bold text-status-danger underline hover:no-underline cursor-pointer rounded"
                                      >
                                        {'Disable 2FA'}
                                      </button>
                                    </>
                                  ) : (
                                    <Button type="button" variant="primary" onClick={openTwoFaEnrollForm} className="self-start">
                                      {'Enable 2FA'}
                                    </Button>
                                  )}
                                </div>
                              )}
                            </div>
                          )}
          
                          {/* Enrollment / re-enrollment. The staged secret exists ONLY in
                              component state (`twoFaSetupData`) for exactly as long as this
                              panel is on screen: never logged, never stored, never in the
                              URL. */}
                          {twoFaSetupData && (
                            <div className="space-y-4 bg-[var(--appearance-surface-muted)] border border-[var(--appearance-border)] rounded-2xl p-4">
                              <h4 className="text-heading font-extrabold text-[var(--appearance-text-primary)]">
                                {adminTotpEnabled
                                  ? ('Set up your replacement authenticator')
                                  : ('Set up two-factor authentication')}
                              </h4>
                              {adminTotpEnabled && (
                                <Banner kind="info">
                                  {'Your current authenticator stays active until you confirm a code from the new one — nothing is switched off while you set this up.'}
                                </Banner>
                              )}
                              <div className="min-w-0 space-y-2 break-words">
                                <p className="text-body font-bold text-[var(--appearance-text-primary)]">
                                  {'1. Scan this QR code with your authenticator app'}
                                </p>
                                <div className="inline-block rounded-2xl border border-[var(--appearance-border)] bg-[var(--appearance-surface)] p-3">
                                  <QRCodeSVG
                                    value={twoFaSetupData.otpauthUrl}
                                    size={TWO_FA_QR_SIZE}
                                    marginSize={TWO_FA_QR_MARGIN}
                                    level="M"
                                    role="img"
                                    aria-label={'QR code that adds this Return4me administrator account to an authenticator app'}
                                    title={'Two-factor authentication setup QR code'}
                                  />
                                </div>
                              </div>
                              <div className="min-w-0 space-y-2 break-words">
                                <p className="text-body font-bold text-[var(--appearance-text-primary)]">
                                  {'2. Or enter this setup key manually'}
                                </p>
                                <div className="flex flex-wrap items-center gap-2">
                                  <code className="font-mono text-caption bg-[var(--appearance-surface)] border border-[var(--appearance-border)] rounded-lg px-3 py-2 break-all select-all text-[var(--appearance-text-primary)]">
                                    {twoFaSetupData.secret}
                                  </code>
                                  <Button type="button" variant="secondary" size="sm" onClick={copyTwoFaSecret}>
                                    <Copy size={ICON_SIZE.metadata} aria-hidden="true" />
                                    {'Copy setup key'}
                                  </Button>
                                </div>
                                {twoFaCopied === 'secret' && (
                                  <p role="status" className="text-caption font-bold text-status-success">
                                    {'Setup key copied.'}
                                  </p>
                                )}
                                {twoFaCopyError && (
                                  <p role="alert" className="text-caption font-bold text-status-danger">{twoFaCopyError}</p>
                                )}
                              </div>
                              <form onSubmit={handleTwoFaConfirm} className="space-y-2">
                                <p className="text-body font-bold text-[var(--appearance-text-primary)]">
                                  {'3. Enter the 6-digit code your app shows'}
                                </p>
                                <div className="flex flex-wrap gap-2 items-end">
                                  <div className="space-y-1">
                                    <label htmlFor="twofa-confirm-code" className="block text-caption font-bold text-[var(--appearance-text-primary)]">
                                      {'Verification code'}
                                    </label>
                                    <input
                                      id="twofa-confirm-code"
                                      type="text"
                                      inputMode="numeric"
                                      autoComplete="one-time-code"
                                      maxLength={6}
                                      value={twoFaConfirmCode}
                                      onChange={handleTwoFaCodeChange}
                                      placeholder="123456"
                                      className="w-full h-11 border border-[var(--appearance-border)] rounded-xl px-3 text-body font-mono text-center tracking-widest focus:border-[var(--appearance-focus)]"
                                      required
                                    />
                                  </div>
                                  <Button type="submit" variant="primary" loading={twoFaProcessing} disabled={twoFaConfirmCode.length !== 6}>
                                    {adminTotpEnabled
                                      ? ('Confirm and replace')
                                      : ('Confirm and enable')}
                                  </Button>
                                </div>
                              </form>
                              <button
                                type="button"
                                onClick={cancelTwoFaEnrollForm}
                                className="text-caption font-bold text-[var(--appearance-text-muted)] underline hover:no-underline cursor-pointer rounded"
                              >
                                {'Cancel setup'}
                              </button>
                            </div>
                          )}
          
                          {/* Password re-entry: the server verifies the current password
                              before it issues a secret, so a stolen session token alone
                              cannot (re)enroll an authenticator. */}
                          {!twoFaSetupData && !twoFaRecoveryCodes && twoFaShowEnrollForm && (
                            <form
                              onSubmit={(e) => {
                                e.preventDefault();
                                void handleTwoFaStartSetup();
                              }}
                              className="space-y-2 bg-[var(--appearance-surface-muted)] border border-[var(--appearance-border)] rounded-2xl p-4"
                            >
                              <p className="text-body text-[var(--appearance-text-muted)]">
                                {adminTotpEnabled
                                  ? ('Confirm your password to stage a replacement authenticator. Your current authenticator stays active until you confirm a code from the new one.')
                                  : ('Confirm your password to begin. A stolen session on its own can never turn 2FA on or replace it.')}
                              </p>
                              <div className="space-y-1">
                                <Input
                                  id="twofa-start-password"
                                  label={'Confirm your password'}
                                  type="password"
                                  showPasswordToggle
                                  autoComplete="current-password"
                                  value={twoFaStartPassword}
                                  onChange={(e) => setTwoFaStartPassword(e.target.value)}
                                  required
                                />
                              </div>
                              <div className="flex flex-wrap items-center gap-2">
                                <Button type="submit" variant="primary" loading={twoFaProcessing} disabled={!twoFaStartPassword}>
                                  {adminTotpEnabled
                                    ? ('Generate new QR code')
                                    : ('Continue')}
                                </Button>
                                <Button type="button" variant="ghost" onClick={cancelTwoFaEnrollForm}>
                                  {'Cancel'}
                                </Button>
                              </div>
                            </form>
                          )}
          
                          {/* Recovery codes — shown ONCE, immediately after a successful
                              /confirm, and never hidden behind a timer. The list lives in
                              component state only and is cleared when acknowledged. */}
                          {twoFaRecoveryCodes && (
                            <div className="space-y-4 bg-[var(--appearance-surface-muted)] border border-[var(--appearance-border)] rounded-2xl p-4">
                              <h4 className="text-heading font-extrabold text-[var(--appearance-text-primary)] flex items-center gap-2">
                                <ShieldAlert size={ICON_SIZE.ui} aria-hidden="true" />
                                {'Save your recovery codes'}
                              </h4>
                              <Banner kind="warning">
                                {'These codes are your backup way in. Each one works a single time, and none of them will be shown again. Save them somewhere safe before you leave this screen.'}
                              </Banner>
                              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                {twoFaRecoveryCodes.map((code) => (
                                  <li
                                    key={code}
                                    className="font-mono text-body tracking-widest text-center break-all bg-[var(--appearance-surface)] border border-[var(--appearance-border)] rounded-lg px-3 py-2 text-[var(--appearance-text-primary)] select-all"
                                  >
                                    {code}
                                  </li>
                                ))}
                              </ul>
                              <div className="flex flex-wrap items-center gap-2">
                                <Button type="button" variant="secondary" size="sm" onClick={copyTwoFaRecoveryCodes}>
                                  <Copy size={ICON_SIZE.metadata} aria-hidden="true" />
                                  {'Copy all codes'}
                                </Button>
                                <Button type="button" variant="primary" onClick={finishTwoFaEnrollment}>
                                  {'Done, I have saved them'}
                                </Button>
                              </div>
                              {twoFaCopied === 'codes' && (
                                <p role="status" className="text-caption font-bold text-status-success">
                                  {'Recovery codes copied.'}
                                </p>
                              )}
                              {twoFaCopyError && (
                                <p role="alert" className="text-caption font-bold text-status-danger">{twoFaCopyError}</p>
                              )}
                            </div>
                          )}
          
                          {adminTotpEnabled && twoFaShowDisableForm && (
                            <form
                              onSubmit={handleTwoFaDisable}
                              className="flex flex-wrap gap-2 items-end bg-status-danger-surface border border-status-danger-border rounded-2xl p-4"
                            >
                              <div className="flex-1 space-y-1">
                                <Input
                                  id="twofa-disable-password"
                                  label={'Confirm password to disable 2FA'}
                                  type="password"
                                  showPasswordToggle
                                  autoComplete="current-password"
                                  value={twoFaDisablePassword}
                                  onChange={(e) => setTwoFaDisablePassword(e.target.value)}
                                  required
                                />
                              </div>
                              <div className="flex flex-wrap items-center gap-2">
                                <Button type="submit" variant="danger" loading={twoFaProcessing}>
                                  {'Disable'}
                                </Button>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  onClick={() => {
                                    setTwoFaDisablePassword('');
                                    setTwoFaShowDisableForm(false);
                                    setTwoFaError('');
                                  }}
                                >
                                  {'Cancel'}
                                </Button>
                              </div>
                            </form>
                          )}
                        </div>
          
                        {/* Administrator Management — the ONE-TIME second-admin
                            provisioning form (POST /api/admin/provision-admin). A
                            self-contained card in the console's Security area, beside
                            2FA: it reads the session token as a prop, posts the exact
                            backend contract through services/adminProvisionAdminApi.ts,
                            and disables itself when the server authoritatively closes
                            the gate. It cannot mint a session for the account it
                            creates — that colleague signs in with their own credentials. */}
                        <AdministratorManagementPanel token={token} />
        </div>
      )}

      {/* Custom Confirmation Modal */}
      {/* UX-15G — this confirmation overlay is the SHARED ui/Modal, not bespoke
          markup: the primitive owns the dialog semantics, the focus trap, focus
          restoration, Escape and the scrim. The six flows that still store their
          title / message / callback in `confirmModal` (delete category, clear
          payment strikes, approve agent, suspend agent, resolve dispute, clear
          reputation flag) render here unchanged. Cancel, the header close
          control, Escape and the scrim all route through closeConfirmModal and
          can only clear the pending request; only Confirm runs the stored
          callback — and it then dismisses at once, so each flow keeps its
          existing close-then-run behaviour. */}
      <Modal
        open={confirmModal !== null}
        onClose={closeConfirmModal}
        title={confirmModal?.title ?? ''}
        closeLabel={'Close'}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={closeConfirmModal}>
              {'Cancel'}
            </Button>
            <Button variant="primary" size="sm" onClick={confirmPendingAction}>
              {'Confirm'}
            </Button>
          </div>
        }
      >
        {confirmModal && (
          <div className="flex items-start gap-3">
            <ShieldAlert
              size={ICON_SIZE.emphasis}
              aria-hidden="true"
              className="shrink-0 mt-0.5 text-[var(--appearance-warning)]"
            />
            <p className="text-[var(--appearance-text-secondary)]">{confirmModal.message}</p>
          </div>
        )}
      </Modal>

      {/* STAGE 3B — the mobile navigation drawer. `MobileDrawer` returns null
          while closed, so nothing inert sits in the DOM on a narrow screen. It
          lists the same destinations the sidebar does (from the shared nav
          registry) and a pick calls the SAME `setActiveTab` handler the sidebar
          buttons call, then closes itself. Below lg it is the only navigation
          presented; at lg and up it renders nothing. */}
      <MobileDrawer
        open={mobileNavOpen}
        onClose={() => setMobileNavOpen(false)}
        activeSection={activeTab}
        onSelect={(section) => setActiveTab(section as typeof activeTab)}
        sections={WIRED_ADMIN_SECTIONS}
      />

      {/* Lightbox Image Zoom Portal */}
      {lightboxImage && (
        // =====================================================================
        // UX-15H — WHY THIS REMAINS A SPECIALIZED OVERLAY, NOT THE SHARED MODAL
        // =====================================================================
        // The shared `Modal` is a CARD dialog: on phones it docks to the bottom
        // of the screen; on desktop it is a bordered, rounded
        // `--appearance-surface` panel capped at `sm:max-w-lg` (32rem / 512px)
        // with a header bar (heading + close control), a padded scrollable body
        // and an optional footer action row. Every one of those is wrong for
        // this surface. The viewer exists so an admin can inspect a document or
        // item photograph BIGGER than any card: the image is contained to
        // `max-w-4xl` / `max-h-[80vh]` and laid directly on a near-opaque black
        // veil — no card, no header, no footer, no padding around the photo and
        // no bottom-sheet behaviour on a phone. Representing that through the
        // primitive would mean `hideTitle` (leaving behind a visible empty
        // header bar, whose border and padding live inside the primitive and
        // cannot be removed from outside), plus a class-order-dependent
        // `sm:max-w-*` override — fighting the primitive at every level, and
        // shrinking the photograph while doing it. So the specialized overlay is
        // KEPT, and only what could be brought into line without touching that
        // contract has changed:
        //
        //   1. It IS a portal now, which is what the marker above has always
        //      claimed. The veil is `fixed inset-0`, and its parent is the
        //      `.fade-in` console root — whose `forwards` entrance animation
        //      leaves `transform: translateY(0)` applied, and a transformed
        //      ancestor is the containing block for `fixed` descendants. The
        //      "full screen" veil was therefore sized to the console rather than
        //      to the viewport (and only for admins whose OS does not request
        //      reduced motion, since that animation is disabled there).
        //      `document.body` carries no transform, so the viewer is now
        //      genuinely viewport-anchored — the same target the shared `Modal`
        //      portals to.
        //   2. Tab is trapped through the EXISTING `utils/modalFocus.ts`, the
        //      very util the primitive uses, so focus can no longer walk out of
        //      the viewer into the console dimmed behind it.
        //   3. A real close control gives that trapped focus somewhere to land,
        //      and gives pointer and screen-reader users an explicit dismissal
        //      beside the pre-existing "click anywhere" and Escape.
        // Deliberately UNCHANGED, because these are not design-system defects:
        //   * `bg-black/90` and the hint's `bg-black/70` — fixed photographic
        //     presentation, not themed surfaces. The `--appearance-scrim` role is
        //     0.6 opaque in the light theme, which would let the console show
        //     through and compete with the photograph under investigation.
        //   * `z-[120]` — above the sticky app header (z-40), the mobile drawer
        //     and the shared dialogs (z-50), whichever page the admin is on.
        //   * `fade-in` — the stylesheet's one sanctioned entrance, already
        //     neutralised under `prefers-reduced-motion`, and 400ms, the top of
        //     the documented deliberate-transition band.
        //   * the hint's `uppercase tracking-wider` pill, which is the console's
        //     accepted eyebrow idiom (the item thumbnail's "Zoom View" pill and
        //     the escrow stat labels use the same one), not a button label.
        //   * the copy: the alt text and the "click anywhere / press Escape"
        //     sentence are preserved verbatim.
        createPortal(
          <div 
            onClick={() => setLightboxImage(null)}
            className="fixed inset-0 z-[120] bg-black/90 flex items-center justify-center p-4 cursor-zoom-out fade-in"
            role="dialog"
            aria-modal="true"
            aria-label="Zoomed photograph"
            tabIndex={-1}
            ref={lightboxCloseRef}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.preventDefault();
                setLightboxImage(null);
                return;
              }
              // The same trap the shared `Modal` wires: Tab stays in the viewer.
              if (lightboxCloseRef.current) trapModalFocus(e.nativeEvent, lightboxCloseRef.current);
            }}
          >
            {/* Close control — a 44px target over the photograph (the same
                fixed-imagery overlay idiom as the hero carousel controls) with
                the same X at `ICON_SIZE.emphasis` the shared `Modal` uses. */}
            <button
              type="button"
              onClick={() => setLightboxImage(null)}
              aria-label={'Close full screen view'}
              className="absolute top-4 right-4 z-10 h-11 w-11 rounded-full bg-black/30 hover:bg-black/50 text-white flex items-center justify-center cursor-pointer transition-colors motion-reduce:transition-none"
            >
              <X size={ICON_SIZE.emphasis} aria-hidden="true" />
            </button>
            <div className="relative max-w-4xl max-h-[90vh] w-full h-full flex flex-col items-center justify-center">
              <img
                src={lightboxImage}
                alt="Zoomed Photograph"
                className="max-w-full max-h-[80vh] object-contain rounded-panel"
                referrerPolicy="no-referrer"
              />
              {/* White on the fixed black pill, not a theme text role: the
                  appearance text roles flip with the theme and resolve to a
                  mid-grey in the light theme, which reads well under 3:1 on a
                  black veil. White over the photograph's own overlay is the
                  existing, theme-independent treatment (the item thumbnail's
                  "Zoom View" pill paints exactly this way). */}
              <p className="text-white text-caption mt-4 font-bold bg-black/70 px-4 py-2 rounded-full uppercase tracking-wider">
                Click anywhere, or press Escape, to close full screen view
              </p>
            </div>
          </div>,
          document.body,
        )
      )}

    </div>
  );
}
