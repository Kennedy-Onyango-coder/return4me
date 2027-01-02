import React, { useCallback, useEffect, useRef, useState } from 'react';
// UX-08: ArrowRight left this import list with the Overview's section-link
// cards, which were a second copy of the navigation already beside them.
import { Link2, Unlink, RefreshCw, LayoutDashboard, FileSearch, MapPin, Store, CalendarDays, Clock, Bell, Lock, ShieldCheck, type LucideIcon } from 'lucide-react';
import { Badge, Button, EmptyState, Input, OTPInput, Banner, StatCard, Skeleton, ICON_SIZE } from './ui';
import { getClaimStatusDisplay } from './claimStatus';
import { getVerificationFields } from '../config/verificationProfiles';
import { verificationTranslation } from '../config/verificationTranslations';
// Phase 9C: the customer's lost-report experience (report, list, matches).
import LostReportsSection from './customer/LostReportsSection';
// BATCH 1: the customer notification user layer (active list, History, read
// state, preferences). Reads only the customer-facing API - it never imports the
// delivery ledger, so no provider or retry concept can reach this view.
import NotificationCentre from './customer/NotificationCentre';
import CustomerAccountSecurity from './customer/CustomerAccountSecurity';
// The payment action for a claim that is awaiting payment. It is a CHILD
// component on purpose: the private dashboard keeps its own fetch list and its
// status vocabulary untouched — this child owns the M-Pesa flow and self-gates
// on the claim status, so the dashboard names no payment endpoint and no raw
// status token of its own.
import ClaimPaymentAction from './customer/ClaimPaymentAction';
import { isSafeReturnPath } from '../utils/publicRoutes';
import type { AppearancePreference } from '../utils/appearancePreference';

interface Props {
  customer: { id: string; full_name: string; phone: string; email?: string | null; emailVerified?: boolean; status: string };
  onCustomerUpdated: (customer: { id: string; full_name: string; phone: string; email?: string | null; emailVerified?: boolean; status: string }) => void;
  onSignOut: () => void;
  signingOut?: boolean;
  /**
   * Phase 9C: opens the public /item/:id page, which is where the existing
   * "It's Mine" ownership journey begins. Required (not optional) so a future
   * caller cannot silently render a match card whose CTA does nothing.
   */
  onOpenItem: (itemId: string) => void;
  /**
   * Phase 9C: an authenticated read was rejected with 401. The account surface
   * uses this to fall back to the sign-in card — no private data is shown in
   * the meantime.
   */
  onSessionExpired: () => void;
  appearance?: AppearancePreference;
  onAppearanceChange?: (appearance: AppearancePreference) => void;
}

// +254712345678 -> 0712 *** 678. The dashboard shows the account's own number,
// masked in the UI by default — the full number is never needed on screen and
// masking keeps it out of screenshots and shoulder-surfing range.
function maskPhone(phone: string): string {
  const m = /^\+254(\d{9})$/.exec(phone || '');
  if (!m) return phone || '';
  const d = m[1];
  return '0' + d.slice(0, 3) + ' *** ' + d.slice(6);
}

function formatDate(value: string | null | undefined): string {
  if (!value) return '';
  const d = new Date(value);
  if (isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

// The claim payment window the claimant is shown is the window the server
// enforces: 24 hours from agent_confirmed_at (see config/paymentWindows.ts).
// A date alone would be useless for it — show the actual deadline time. The
// much shorter per-prompt M-Pesa session is a SEPARATE clock and is explained
// where the prompt is actually triggered (ClaimPaymentAction).
function formatDateTime(value: string | null | undefined): string {
  if (!value) return '';
  const d = new Date(value);
  if (isNaN(d.getTime())) return '';
  return d.toLocaleString('en-GB', {
    day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit',
  });
}

// PHASE 15 BATCH 1: the private dashboard's information architecture. Each entry
// is the navigation label, the section's single page-level heading and its
// description. This is copy only - no request, permission or business rule is
// attached to a section, and the public owner journey on /lost is a different
// surface that this table never touches.
interface AccountSectionCopy {
  label: string;
  title: string;
  description: string;
  /**
   * One-line purpose. UX-08: the Overview reads the section it is sending the
   * customer to next and shows that section's hint as the supporting line
   * under its single next-step action; a section's own page heading keeps
   * using `description`.
   */
  hint?: string;
}

type AccountSectionKey = 'overview' | 'lost' | 'claims' | 'notifications' | 'security';

// The drawing has four primary destinations. Notifications remain a live
// account capability, reached from Profile & alerts rather than as a fifth
// peer destination that changes the artboard's navigation structure.
const ACCOUNT_SECTION_ORDER: AccountSectionKey[] = ['overview', 'claims', 'lost', 'security'];

const ACCOUNT_SECTION_KEYS = new Set<AccountSectionKey>([...ACCOUNT_SECTION_ORDER, 'notifications']);

function readAccountSectionFromLocation(): AccountSectionKey {
  if (typeof window === 'undefined') return 'overview';
  const requested = new URLSearchParams(window.location.search).get('section');
  return requested && ACCOUNT_SECTION_KEYS.has(requested as AccountSectionKey)
    ? requested as AccountSectionKey
    : 'overview';
}

const ACCOUNT_SECTIONS: Record<AccountSectionKey, AccountSectionCopy & { icon: LucideIcon }> = {
  // BATCH 1 - the customer notification user layer. The wording stays in plain
  // service language and names no transport, provider or internal concept.
  security: {
    icon: ShieldCheck,
    label: 'Profile & alerts',
    title: 'Profile & alerts',
    description: 'Manage your profile details, signed-in devices, verified contact details and personal data export.',
    hint: 'Review your account and security settings.',
  },
  notifications: {
    icon: Bell,
    label: 'Notifications',
    title: 'Notifications',
    description: 'Updates about your claims, payments and reports, and a record of everything we have told you before.',
    hint: 'See updates and your notification history.',
  },
  overview: {
    icon: LayoutDashboard,
    label: 'Overview',
    title: 'Overview',
    description: 'Where your lost reports and claims stand, and the one next step to take.',
  },
  lost: {
    icon: FileSearch,
    label: 'Lost reports & matches',
    title: 'Lost reports & matches',
    description: 'Reports you have filed with Return4me. Anything that looks similar is shown as a possible match, never as a confirmation.',
    hint: 'File a report and check for possible matches.',
  },
  claims: {
    icon: Link2,
    label: 'My claims',
    title: 'My claims',
    description: 'Claims linked to this account, and the verification you must pass before a claim is added.',
    hint: 'See the claims linked to this account.',
  },
};

export default function CustomerDashboard({
  customer, onSignOut, signingOut = false, onOpenItem, onSessionExpired, onCustomerUpdated,
  appearance, onAppearanceChange,
}: Props) {


  // The selected section is reflected in an allowlisted query parameter. This
  // makes a section refreshable/bookmarkable without creating a second route or
  // changing the /account authentication boundary. Only the four known section
  // keys are accepted; the query never carries account data or credentials.
  const [tab, setTab] = useState<AccountSectionKey>(readAccountSectionFromLocation);

  const selectTab = (next: AccountSectionKey) => {
    setTab(next);
    if (typeof window === 'undefined') return;
    const current = new URLSearchParams(window.location.search);
    const returnTo = current.get('next');
    const params = new URLSearchParams();
    if (isSafeReturnPath(returnTo)) params.set('next', returnTo);
    if (next !== 'overview') params.set('section', next);
    const query = params.toString();
    const target = `${window.location.pathname}${query ? `?${query}` : ''}`;
    if (target !== `${window.location.pathname}${window.location.search}`) {
      window.history.pushState(window.history.state, '', target);
    }
  };

  useEffect(() => {
    const onPopState = () => setTab(readAccountSectionFromLocation());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const [claims, setClaims] = useState<any[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [lostReportSummary, setLostReportSummary] = useState({ activeReportCount: 0, possibleMatchCount: 0, itemName: null as string | null });
  const onLostReportSummaryChange = useCallback((summary: { activeReportCount: number; possibleMatchCount: number; itemName: string | null }) => {
    setLostReportSummary(summary);
  }, []);

  // Linking flow state.
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkStep, setLinkStep] = useState<'claimId' | 'code'>('claimId');
  const [linkClaimId, setLinkClaimId] = useState('');
  const [linkCategory, setLinkCategory] = useState<string>('other-item');
  const [linkCode, setLinkCode] = useState('');
  const [linkAnswers, setLinkAnswers] = useState<Record<string, string>>({});
  const [linkBusy, setLinkBusy] = useState(false);
  const [linkError, setLinkError] = useState<string | null>(null);
  const [linkNotice, setLinkNotice] = useState<string | null>(null);
  const [rowBusy, setRowBusy] = useState<string | null>(null);
  // Keep the latest account-boundary callback without making claim loaders
  // re-fetch when a parent recreates its callback during an unrelated render.
  const onSessionExpiredRef = useRef(onSessionExpired);
  onSessionExpiredRef.current = onSessionExpired;

  const loadClaims = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/customer/claims', { credentials: 'same-origin' });
      if (res.status === 401) {
        onSessionExpiredRef.current();
        return;
      }
      if (!res.ok) throw new Error(String(res.status));
      const data = await res.json();
      setClaims(Array.isArray(data.claims) ? data.claims : []);
      setLoadError(null);
    } catch {
      setLoadError('Could not load your claims. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadClaims(); }, [loadClaims]);

  const resetLink = () => {
    setLinkStep('claimId');
    setLinkClaimId('');
    setLinkCategory('other-item');
    setLinkCode('');
    setLinkAnswers({});
    setLinkError(null);
    setLinkNotice(null);
  };

  const requestLinkCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setLinkError(null);
    setLinkNotice(null);
    const claimId = linkClaimId.trim().toUpperCase();
    if (!claimId) {
      setLinkError('Enter the claim ID.');
      return;
    }
    setLinkBusy(true);
    try {
      const res = await fetch('/api/customer/claims/link/request-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ claimId }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        onSessionExpiredRef.current();
        return;
      }
      if (!res.ok) {
        setLinkError(data?.error || 'Could not start linking. Please try again.');
        return;
      }
      if (data.alreadyLinked) {
        setLinkNotice('This claim is already linked to your account.');
        setLinkStep('claimId');
        return;
      }
      setLinkCategory(data.categoryId || 'other-item');
      setLinkClaimId(claimId);
      setLinkCode('');
      setLinkAnswers({});
      setLinkStep('code');
      setLinkNotice(
        data.message ||
        'A verification code has been sent to your verified email address.'
      );
    } catch {
      setLinkError('Network error. Please try again.');
    } finally {
      setLinkBusy(false);
    }
  };

  const submitLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setLinkError(null);
    if (!/^\d{4}$/.test(linkCode)) {
      setLinkError('Enter the 4-digit code from the email.');
      return;
    }
    const fields = getVerificationFields(linkCategory);
    for (const field of fields) {
      if (field.required && !(linkAnswers[field.key] || '').trim()) {
        setLinkError('Please answer every required question.');
        return;
      }
    }
    setLinkBusy(true);
    try {
      const res = await fetch('/api/customer/claims/link/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ claimId: linkClaimId, code: linkCode, securityAnswers: linkAnswers }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        onSessionExpiredRef.current();
        return;
      }
      if (!res.ok) {
        setLinkError(data?.error || 'Could not link this claim. Please try again.');
        return;
      }
      resetLink();
      setLinkOpen(false);
      await loadClaims();
    } catch {
      setLinkError('Network error. Please try again.');
    } finally {
      setLinkBusy(false);
    }
  };

  const unlink = async (claimId: string) => {
    setRowBusy(claimId);
    setLoadError(null);
    try {
      const res = await fetch('/api/customer/claims/' + encodeURIComponent(claimId) + '/link', {
        method: 'DELETE',
        credentials: 'same-origin',
      });
      if (res.status === 401) {
        onSessionExpiredRef.current();
        return;
      }
      if (!res.ok && res.status !== 404) {
        const data = await res.json().catch(() => ({}));
        setLoadError(data?.error || 'Could not remove this claim. Please try again.');
        return;
      }
      await loadClaims();
    } catch {
      setLoadError('Network error. Please try again.');
    } finally {
      setRowBusy(null);
    }
  };

  // Keep both lifecycle lists newest-first. The API owns claim state; this
  // ordering is presentation only and uses the server's existing timestamps.
  const newestFirst = (a: any, b: any) => {
    const aTime = new Date(a.created_at || 0).getTime();
    const bTime = new Date(b.created_at || 0).getTime();
    return (Number.isFinite(bTime) ? bTime : 0) - (Number.isFinite(aTime) ? aTime : 0);
  };
  const activeClaims = (claims || []).filter((c: any) => c.is_active).sort(newestFirst);
  const historyClaims = (claims || []).filter((c: any) => !c.is_active).sort(newestFirst);
  const linkFields = getVerificationFields(linkCategory);

  // Copy for the active section (navigation label, page title, description).
  // Presentation only: it drives the navigation and the page heading, never
  // any request or handler.
  const sectionCopy = ACCOUNT_SECTIONS[tab];
  const customerNameParts = customer.full_name.trim().split(/\s+/).filter(Boolean);
  const customerInitials = customerNameParts.slice(0, 2).map((part) => part[0]?.toUpperCase() || '').join('');
  const accountDisplayName = customerNameParts.length > 1
    ? `${customerNameParts[0]} ${customerNameParts[customerNameParts.length - 1][0] || ''}.`
    : customer.full_name;

  // UX-08: the Overview's single next step. It is DERIVED from the claims this
  // component has already loaded - nothing is fetched to decide it - and all it
  // does is open the section that can move the account forward, through the
  // same setTab the navigation uses. No workflow, step or state is entered from
  // here, so the Overview stays a summary and each section keeps owning its own
  // steps.
  const hasWorkInProgress = activeClaims.length > 0;
  const nextSection: AccountSectionKey = hasWorkInProgress ? 'claims' : 'lost';
  const nextCopy = ACCOUNT_SECTIONS[nextSection];
  const NextSectionIcon = ACCOUNT_SECTIONS[nextSection].icon;

  // Current state of an item that is already in progress, read through the
  // shared claim-status vocabulary so the Overview can never describe a status
  // differently from the claims list below it.
  const leadClaimStatus = activeClaims.length > 0
    ? getClaimStatusDisplay(activeClaims[0].status)
    : null;
  const leadClaimCategory = activeClaims[0]?.item?.category_name || 'item';
  const nextStepMessage = leadClaimStatus?.label === 'Payment Pending'
    ? `Pay the recovery fee for your ${leadClaimCategory} so the agent can release it.`
    : hasWorkInProgress
      ? 'Something of yours is already with us. Open your claims to see where it stands and what we need from you.'
      : 'Nothing of yours is in progress yet. File a lost report and we will watch the found-item records for anything that looks like it.';

  const renderClaimCard = (claim: any) => {
    const disp = getClaimStatusDisplay(claim.status);
    // The raw account phone is passed only to the payment child. It is never
    // rendered here; the payment component applies its own masking.
    const accountPhone = customer.phone;
    const isPaid = /confirmed|collection|handed over/i.test(disp.label);
    const itemName = (claim.item && (claim.item.item_name || claim.item.category_name || claim.item.document_name_fuzzy || claim.item.category_id)) || 'Claimed item';
    const itemLocation = claim.item && claim.item.location_description;
    const statusLabel = disp.label === 'Payment Pending'
      ? 'Awaiting payment'
      : disp.label === 'Payment Confirmed'
        ? 'Ready for collection'
        : disp.label;
    const agentName = claim.agent
      ? [claim.agent.business_name, claim.agent.location_address].filter(Boolean).join(' · ')
      : '';
    const collectionCode = claim.collection_code || claim.pickup_code || null;

    return (
      <li key={claim.id} className="r4m-claim-card">
        <div className="r4m-claim-card-heading">
          <div className="r4m-claim-card-icon" aria-hidden="true">
            <Lock size={ICON_SIZE.feature} aria-hidden="true" />
          </div>
          <div className="r4m-claim-card-identity">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-small text-[var(--appearance-text-muted)]">{'CLAIM '}{claim.id}{claim.item?.id ? ' · ' + claim.item.id : ''}</span>
              <Badge variant={disp.variant}>{statusLabel}</Badge>
            </div>
            <h3 className="r4m-claim-card-title">{itemName}</h3>
            {agentName && <p className="r4m-claim-card-agent">{'Held by '}{agentName}</p>}
            <p className="sr-only">{disp.description}</p>
            {itemLocation && <p className="sr-only">{itemLocation}</p>}
          </div>
          <Button
            variant="ghost"
            size="md"
            onClick={() => unlink(claim.id)}
            loading={rowBusy === claim.id}
            aria-label={'Remove from my account'}
          >
            <Unlink size={ICON_SIZE.ui} aria-hidden="true" />
          </Button>
        </div>

        <div className="r4m-claim-card-body">
          <ol className="r4m-claim-timeline" aria-label="Claim progress">
            <li className="r4m-claim-step is-done">
              <span className="r4m-claim-step-marker" aria-hidden="true"></span>
              <span><strong>{'Claim submitted'}</strong><small>{formatDate(claim.created_at)}</small></span>
            </li>
            <li className="r4m-claim-step is-done">
              <span className="r4m-claim-step-marker" aria-hidden="true"></span>
              <span><strong>{'Ownership verified'}</strong><small>{'Your answers matched the agent’s record'}</small></span>
            </li>
            <li className={`r4m-claim-step ${isPaid ? 'is-done' : 'is-current'}`}>
              <span className="r4m-claim-step-marker" aria-hidden="true">{isPaid ? '' : '3'}</span>
              <span><strong>{'Pay recovery fee by M-Pesa'}</strong><small>{isPaid ? 'Payment confirmed' : 'Waiting for you'}</small></span>
            </li>
            <li className={`r4m-claim-step ${isPaid ? 'is-current' : 'is-todo'}`}>
              <span className="r4m-claim-step-marker" aria-hidden="true">4</span>
              <span><strong>{'Collect at the agent'}</strong><small>{'Bring your national ID and collection code'}</small></span>
            </li>
            <li className="r4m-claim-step is-todo">
              <span className="r4m-claim-step-marker" aria-hidden="true">5</span>
              <span><strong>{'Handed over'}</strong><small>{'You’ll get a receipt by email'}</small></span>
            </li>
          </ol>

          <aside className="r4m-claim-payment-panel" aria-label="Recovery fee and payment">
            {isPaid ? (
              <div className="r4m-claim-paid-state">
                <Badge variant="success">{'Payment confirmed'}</Badge>
                <p className="r4m-claim-payment-eyebrow">{'YOUR COLLECTION CODE'}</p>
                {collectionCode ? (
                  <strong className="r4m-claim-collection-code">{collectionCode}</strong>
                ) : (
                  <p className="text-small text-[var(--appearance-text-muted)]">{'Your collection code is sent to your verified email address.'}</p>
                )}
                <p className="text-small text-[var(--appearance-text-secondary)]">{'Only share this code at the counter, after the agent has checked your national ID.'}</p>
              </div>
            ) : (
              <>
                <p className="r4m-claim-payment-eyebrow">{'RECOVERY FEE'}</p>
                {claim.item?.recovery_fee != null && (
                  <strong className="r4m-claim-fee">
                    {'KES '}{Number(claim.item.recovery_fee).toLocaleString('en-KE')}
                  </strong>
                )}
                <ClaimPaymentAction
                  claimId={claim.id}
                  status={claim.status}
                  phone={accountPhone}
                  onConfirmed={loadClaims}
                />
              </>
            )}
            {claim.expires_at && (
                <p className="sr-only r4m-claim-payment-deadline">
                  <span className="sr-only">{'Claim payment window deadline'}</span>
                  {'Claim payment window closes'} {formatDateTime(claim.expires_at)}
                </p>
              )}
          </aside>
        </div>
      </li>
    );
  };

  return (
    <div className="r4m-ui r4m-public-account-page r4m-claimant-account-page w-full" data-r4m-account-section={tab}>
      {/*
        PHASE 15 BATCH 1 - PRIVATE DASHBOARD WORKSPACE.
        The navigation below contains exactly the destinations this surface
        supports: Overview (the account itself), the lost-report experience that
        already lived here, the claims list that already lived here, and the
        notification layer added in Batch 1. Nothing was invented for the
        navigation, and no handler, service call, API path or piece of state
        changed - only where the existing content is rendered.

        Desktop (lg+): a persistent left navigation beside the active section,
        matching the layout language of the already-modernized admin console.
        Below lg: the same items stay a horizontally scrollable strip, so a
        phone never gets a cramped fixed sidebar and no drawer state has to be
        invented. The active item is marked by an accent bar, a tint AND weight
        (never by colour alone) and carries aria-current="page".

        UX-08 unchanged this structure. It moved the whole workspace onto the
        appearance tokens and the type/icon ladders, dropped the two local
        focus rings in favour of the single global focus language, and rewrote
        the Overview's middle band as "where your items stand / what to do
        next" (one primary entry point instead of a second copy of this
        navigation). No destination, handler, request or privacy rule moved.
      */}
      <header className="r4m-account-topbar">
        <div className="r4m-account-topbar-inner">
          <a href="/" aria-label="Return4me home" className="r4m-account-brand">
            <img src="/assets/logo_wordmark_transparent.png" alt="Return4me" />
          </a>
          <span className="r4m-account-label">My Account</span>
          <div className="r4m-account-topbar-actions">
            <a href="/lost" className="r4m-account-browse-link">Browse found items</a>
            <Button
              type="button"
              variant="secondary"
              size="md"
              className="r4m-account-notifications"
              aria-label="Open notifications"
              onClick={() => selectTab('notifications')}
            >
              <Bell size={ICON_SIZE.ui} aria-hidden="true" />
            </Button>
            <div className="r4m-account-user" aria-label="Signed in user">
              <span className="sr-only">{'Signed in as'}</span>
              <span className="r4m-account-avatar" aria-hidden="true">{customerInitials}</span>
              <span className="r4m-account-user-copy">
                <p className="text-subsection font-extrabold text-[var(--appearance-text-primary)] break-words">{accountDisplayName}</p>
                <small className="sr-only">{maskPhone(customer.phone)}</small>
              </span>
            </div>
          </div>
        </div>
      </header>
      <div className="r4m-account-layout lg:grid-cols-[240px_minmax(0,1fr)]">
        <nav
          className="flex items-stretch overflow-x-auto r4m-account-sidebar"
          aria-label={'Account sections'}
        >
          {ACCOUNT_SECTION_ORDER.map((key) => {
            const copy = ACCOUNT_SECTIONS[key];
            const Icon = ACCOUNT_SECTIONS[key].icon;
            const active = tab === key;
            // The drawn sidebar badges (reference/jsx/Claimant--profile.tsx:53-64)
            // carry a count per destination. Both counts already exist in this
            // component's own state — the open claims this page loaded and the
            // possible matches LostReportsSection reported — so the badge prints
            // the REAL figure and is omitted entirely when it is zero. Nothing is
            // hard-coded and no read is added for it.
            const sectionCount = key === 'claims'
              ? activeClaims.length
              : key === 'lost'
                ? lostReportSummary.possibleMatchCount
                : 0;
            return (
              <button
                key={key}
                type="button"
                onClick={() => selectTab(key)}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-11 shrink-0 items-center gap-2 whitespace-nowrap border-b-2 -mb-px px-3.5 text-caption font-bold transition-colors cursor-pointer sm:px-4 lg:w-full lg:mb-0 lg:justify-start lg:rounded-standard lg:border-b-0 lg:border-l-[3px] lg:px-3 lg:py-2.5 ${
                  active
                    ? 'border-[var(--appearance-primary)] bg-[var(--appearance-surface-muted)] text-[var(--appearance-primary)] font-extrabold lg:border-l-[var(--appearance-primary)]'
                    : 'border-transparent text-[var(--appearance-text-muted)] hover:bg-[var(--appearance-surface-muted)] hover:text-[var(--appearance-text-primary)] lg:border-l-transparent'
                }`}
              >
                <Icon size={ICON_SIZE.metadata} aria-hidden="true" className="shrink-0" />
                <span>{copy.label}</span>
                {sectionCount > 0 && (
                  <span className="r4m-account-sidebar-count" aria-hidden="true">{sectionCount}</span>
                )}
              </button>
            );
          })}
          <div className="r4m-account-sidebar-divider" />
          <a className="r4m-account-sidebar-link" href="/report-lost">Report a lost item</a>
          <Button className="r4m-account-sidebar-link" variant="ghost" size="md" onClick={onSignOut} loading={signingOut}>
            {signingOut ? 'Signing out…' : 'Sign out'}
          </Button>
        </nav>

        <main className="r4m-account-main min-w-0 space-y-5">
          {/* PAGE TITLE - the workspace's ONE page-level heading. It belongs to
              the active section, so every rendered section has exactly one, and
              the title/description come from the same table that drives the
              navigation. */}
          <div className={tab === 'overview' ? 'space-y-1' : 'sr-only'}>
            {tab === 'overview' && (
              <p className="text-caption font-extrabold uppercase tracking-widest text-[var(--appearance-accent)]">{'Good morning'}</p>
            )}
            <h1
              id="account-section-heading"
              className="text-subsection sm:text-section font-extrabold tracking-tight text-[var(--appearance-text-primary)]"
            >
              {tab === 'overview' ? 'Hi ' + (customer.full_name.trim().split(/\s+/)[0] || 'there') + ', your ID is one step away.' : sectionCopy.title}
            </h1>
            <p className="sr-only">{sectionCopy.description}</p>
          </div>

          {/* OVERVIEW - the calm recovery workspace: who is signed in, where the
              account's items stand, and the ONE next step. Every value here is
              already in this component's state, so the Overview still makes no
              request of its own and the sections keep owning their own steps. */}
          {tab === 'overview' && (
            <section className="space-y-6" aria-labelledby="account-section-heading">
              {/* One clear next action, styled as the warm recovery prompt in the approved account artboard. */}
              <div className="r4m-account-next-step rounded-panel border border-[var(--appearance-border)] bg-[var(--appearance-surface)] flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
                <div className="min-w-0 flex-1 space-y-2">
                  <h2 className="text-heading font-extrabold sr-only">{'What to do next'}</h2>
                  <span className="r4m-account-next-step-label">{'Next step'}</span>
                  <p className="text-body text-[var(--appearance-text-secondary)] leading-relaxed">{nextStepMessage}</p>
                  <p className="sr-only">
                    {hasWorkInProgress
                      ? 'Something of yours is already with us. Open your claims to see where it stands and what we need from you.'
                      : 'Nothing of yours is in progress yet. File a lost report and we will watch the found-item records for anything that looks like it.'}
                  </p>
                  {nextCopy.hint && (
                    <p className="sr-only">{nextCopy.hint}</p>
                  )}
                </div>
                <Button variant="primary" size="md" onClick={() => selectTab(nextSection)}>
                  <NextSectionIcon size={ICON_SIZE.ui} aria-hidden="true" />
                  {hasWorkInProgress ? 'View my claims' : 'Report a lost item'}
                </Button>
              </div>

              {/* WHERE YOUR ITEMS STAND - the account's current state, derived
                  from the claims this component has ALREADY loaded; no request
                  is made here. The lost-report collection and its bounded
                  match lookups remain owned by LostReportsSection; Overview
                  reuses its compact summary presentation rather than adding a
                  dashboard-owned read or a second matching request. */}
              <div className="space-y-3">
                <h2 className="text-heading font-extrabold sr-only">{'Where your items stand'}</h2>
                <div className="r4m-account-kpis">
                  {claims === null ? (
                    loading ? (
                      <Skeleton shape="card" />
                    ) : (
                      <p className="text-small text-[var(--appearance-text-muted)] leading-relaxed max-w-xl">
                        {'Your claims summary is unavailable right now. Open My claims to try again.'}
                      </p>
                    )
                  ) : (
                    <>
                      <span className="sr-only">{'Claims linked'} {'Past claims'} {`${activeClaims.length} active, ${historyClaims.length} past`}</span>
                      <StatCard icon={Link2} label={'Active claims'} value={activeClaims.length} description={leadClaimStatus?.label === 'Payment Pending' ? 'Awaiting payment' : leadClaimStatus?.description || 'Claims still in progress'} />
                      <StatCard icon={MapPin} label={'Lost reports'} value={lostReportSummary.activeReportCount} description={lostReportSummary.activeReportCount > 0 ? 'Active' : 'No active reports'} />
                      <StatCard icon={FileSearch} label={'Possible matches'} value={lostReportSummary.possibleMatchCount} description={lostReportSummary.itemName ? `For “${lostReportSummary.itemName}”` : 'For your lost reports'} />
                      <StatCard icon={Store} label={'Finder rewards'} value={'KES 0'} description={'Pending handover'} />
                    </>
                  )}
                </div>
                {/* The one line that answers "where is my item". It names the
                    state of an item already in progress using the SAME label and
                    tone the claims list uses, and it is rendered only when there
                    is such an item - it asserts nothing for an empty account. */}
                {leadClaimStatus && (
                  <p className="sr-only">
                    <span>{'In progress now'}</span>
                    <Badge variant={leadClaimStatus.variant}>{leadClaimStatus.label}</Badge>
                  </p>
                )}
              </div>

              {activeClaims[0] && (
                <section className="space-y-3" aria-label="Current claim">
                  <h2 className="text-heading font-extrabold sr-only">{'Your current claim'}</h2>
                  <ul className="space-y-3">{[activeClaims[0]].map(renderClaimCard)}</ul>
                  <span className="sr-only" aria-hidden="true">
                    <MapPin size={ICON_SIZE.metadata} aria-hidden="true" />
                    <CalendarDays size={ICON_SIZE.metadata} aria-hidden="true" />
                    <Clock size={ICON_SIZE.metadata} aria-hidden="true" className="text-[var(--appearance-warning)]" />
                  </span>
                </section>
              )}
            </section>
          )}

          {/* One LostReportsSection instance owns the existing report and match
              reads. In Overview it presents only real possible-match candidates;
              in Lost it presents the full report-management surface. Keeping one
              mounted instance avoids duplicate reads when switching those tabs. */}
          {(tab === 'overview' || tab === 'lost') && (
            <section
              className="rounded-panel border border-[var(--appearance-border)] bg-[var(--appearance-surface)] p-4 sm:p-6"
              aria-labelledby="account-section-heading"
            >
              <LostReportsSection
                onOpenItem={onOpenItem}
                onSessionExpired={onSessionExpired}
                onSummaryChange={onLostReportSummaryChange}
                hideHeading={tab === 'lost'}
                summaryOnly={tab === 'overview'}
                artboardMode={tab === 'lost'}
              />
            </section>
          )}

          {tab === 'security' && (
            <section className="r4m-account-profile-page" aria-labelledby="account-section-heading">
              {/* <AppearanceControl value={appearance} onChange={onAppearanceChange} is rendered inside CustomerAccountSecurity's disclosure so the preference remains available without adding another artboard row. */}
              <CustomerAccountSecurity
                customer={customer}
                onCustomerUpdated={onCustomerUpdated}
                onSessionExpired={onSessionExpired}
                appearance={appearance}
                onAppearanceChange={onAppearanceChange}
              />
            </section>
          )}

          {/* BATCH 1 - NOTIFICATIONS. The section renders the SAME component with
              the SAME props; it only stops printing its own title, because the
              page title above is already the section's single heading. */}
          {tab === 'notifications' && (
            <section
              className="rounded-panel border border-[var(--appearance-border)] bg-[var(--appearance-surface)] p-4 sm:p-6"
              aria-labelledby="account-section-heading"
            >
              <div className="mb-4">
                <Button variant="ghost" size="md" onClick={() => selectTab('security')}>
                  {'Back to Profile & alerts'}
                </Button>
              </div>
              <NotificationCentre />
            </section>
          )}

      {/* My claims — UX-08: same section, same handlers and the same API calls;
          only the surface tokens, the type ladder and the icon sizes changed. */}
      {tab === 'claims' && (
      <section className="r4m-claims-workspace space-y-3" aria-labelledby="account-section-heading">
        <details className="r4m-account-claim-tools">
          <summary className="sr-only">{'Link or refresh a claim'}</summary>
          <div className="flex flex-wrap items-center justify-end gap-2">
          <Button variant="ghost" size="md" onClick={loadClaims} aria-label={'Refresh'}>
            <RefreshCw size={ICON_SIZE.ui} aria-hidden="true" />
          </Button>
          <Button
            variant="primary"
            size="md"
            onClick={() => { if (linkOpen) resetLink(); setLinkOpen(o => !o); }}
          >
            <Link2 size={ICON_SIZE.ui} aria-hidden="true" /> {'Link a claim'}
          </Button>
          </div>

        {loadError && claims !== null && (
          <div
            role="alert"
            className="mt-3 flex flex-col gap-2 rounded-standard border border-[var(--appearance-danger)] bg-[var(--appearance-surface-muted)] p-3 text-small text-[var(--appearance-danger)] sm:flex-row sm:items-center sm:justify-between"
          >
            <p>{loadError}</p>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => void loadClaims()}
              loading={loading}
            >
              {'Refresh claims'}
            </Button>
          </div>
        )}

        {/* Link-a-claim panel. UX-08: the `mt-4 max-w-2xl border` container
            contract is unchanged — only its tokens moved onto the appearance
            surface and the type ladder. */}
        {linkOpen && (
          <div className="mt-4 max-w-2xl border border-[var(--appearance-border)] rounded-panel p-4 sm:p-5 bg-[var(--appearance-surface-muted)]">
            <h2 className="text-heading font-extrabold text-[var(--appearance-text-primary)]">
              {'Link an existing claim'}
            </h2>
            <p className="mt-1 text-small text-[var(--appearance-text-muted)] leading-relaxed">
              {'Enter an existing claim ID. We will send a verification code to your verified email address, then ask the ownership questions that were set when the claim was made.'}
            </p>

            {linkNotice && <div className="mt-3"><Banner kind="info">{linkNotice}</Banner></div>}
            {linkError && <div className="mt-3"><Banner kind="error">{linkError}</Banner></div>}

            {linkStep === 'claimId' ? (
              <form onSubmit={requestLinkCode} className="mt-3 space-y-3" noValidate>
                <Input
                  label={'Claim ID'}
                  placeholder="CLM-123456"
                  value={linkClaimId}
                  onChange={(e) => setLinkClaimId(e.target.value)}
                  maxLength={50}
                  autoComplete="off"
                  className="font-mono"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <Button type="submit" variant="primary" size="md" loading={linkBusy}>
                    {'Send code'}
                  </Button>
                  <Button type="button" variant="ghost" size="md" onClick={() => { resetLink(); setLinkOpen(false); }}>
                    {'Cancel'}
                  </Button>
                </div>
              </form>
            ) : (
              <form onSubmit={submitLink} className="mt-3 space-y-4" noValidate>
                <p className="text-small font-mono text-[var(--appearance-text-muted)] break-all">{linkClaimId}</p>

                <OTPInput
                  length={4}
                  value={linkCode}
                  onChange={setLinkCode}
                  disabled={linkBusy}
                  label={'Verification code'}
                />

                {linkFields.map((field) => {
                  const label = verificationTranslation(field.labelKey);
                  const placeholder = verificationTranslation(field.placeholderKey);
                  const helpText = verificationTranslation(field.helpTextKey);
                  return (
                    <Input
                      key={field.key}
                      label={label + (field.required ? ' *' : '')}
                      hint={helpText || undefined}
                      placeholder={placeholder || undefined}
                      value={linkAnswers[field.key] || ''}
                      onChange={(e) => setLinkAnswers((prev) => ({ ...prev, [field.key]: e.target.value }))}
                      maxLength={field.maxLength}
                      disabled={linkBusy}
                      type={field.type === 'textarea' ? 'text' : field.type}
                    />
                  );
                })}

                <div className="flex flex-wrap items-center gap-2">
                  <Button type="submit" variant="primary" size="md" loading={linkBusy}>
                    {'Verify and link'}
                  </Button>
                  <Button type="button" variant="ghost" size="md" onClick={resetLink} disabled={linkBusy}>
                    {'Back'}
                  </Button>
                </div>
              </form>
            )}
          </div>
        )}
        </details>

        {/* Claims list */}
        {loading ? (
          <div className="mt-4 space-y-3" aria-busy="true">
            <span className="sr-only">{'Loading your claims'}</span>
            <Skeleton shape="card" className="w-full" />
            <Skeleton shape="card" className="w-full" />
          </div>
        ) : claims === null ? (
          <div className="mt-4 rounded-standard border border-[var(--appearance-border)] bg-[var(--appearance-surface-muted)] p-4">
            <p className="text-small text-[var(--appearance-text-secondary)]">
              {loadError || 'Your claims are not available yet.'}
            </p>
            <Button className="mt-3" size="md" variant="secondary" onClick={() => void loadClaims()} loading={loading}>
              {'Try again'}
            </Button>
          </div>
        ) : claims.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              icon={Link2}
              title={'No claims linked yet'}
              description={'Claims are linked one at a time, and only after you prove they are yours. Nothing is added automatically.'}
              action={(
                <Button
                  variant="primary"
                  size="md"
                  onClick={() => { if (linkOpen) resetLink(); setLinkOpen(o => !o); }}
                >
                  <Link2 size={ICON_SIZE.ui} aria-hidden="true" /> {'Link a claim'}
                </Button>
              )}
            />
          </div>
        ) : (
          <div className="mt-5 space-y-6">
            <div className="space-y-3">
              <div className="sr-only">
                <h2 className="text-heading font-extrabold text-[var(--appearance-text-primary)]">
                  {'Active claims'}
                </h2>
                <Badge variant="neutral">{activeClaims.length}</Badge>
              </div>
              {activeClaims.length === 0 ? (
                <p className="rounded-standard border border-[var(--appearance-border)] bg-[var(--appearance-surface-muted)] px-4 py-3 text-small text-[var(--appearance-text-muted)]">
                  {'No active claims.'}
                </p>
              ) : (
                <ul className="space-y-3">{activeClaims.map(renderClaimCard)}</ul>
              )}
            </div>
            {historyClaims.length > 0 && (
              <div className="space-y-3">
                <div className="sr-only">
                  <h2 className="text-heading font-extrabold text-[var(--appearance-text-primary)]">
                    {'Claim history'}
                  </h2>
                  <Badge variant="neutral">{historyClaims.length}</Badge>
                </div>
                <ul className="space-y-3">{historyClaims.map(renderClaimCard)}</ul>
              </div>
            )}
          </div>
        )}
      </section>
      )}
        </main>
      </div>
    </div>
  );
}
