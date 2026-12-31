import React, { useState, useEffect, useCallback, useRef, lazy, Suspense } from 'react';
import PublicNav from './components/r4m/PublicNav';
import PublicFooter from './components/r4m/PublicFooter';
import R4mPage from './components/r4m/R4mPage';
import DashboardShell, { type DashboardSurface } from './components/dashboard/DashboardShell';
// Display-only identity helper for the dashboard shell header. It reads the
// admin username/userId CLAIM and never the token itself (see the module docs).
import { readAdminSessionIdentity, adminIdentityLabel } from './services/adminSession';
import HomeView from './components/HomeView';
import ErrorBoundary from './components/ErrorBoundary';
import { Loader2 } from 'lucide-react';
import {
  applyAppearanceMarker,
  browserAppearanceStorage,
  persistAppearance,
  readStoredAppearance,
  resolveAppearance,
  subscribeToSystemAppearance,
  type AppearancePreference,
  type EffectiveAppearance,
} from './utils/appearancePreference';
// Phase 7B public routing foundation. Pure helpers only — every history/DOM
// interaction stays in this file. No routing dependency is introduced.
import {
  parsePublicRoute,
  itemPath,
  accountPath,
  reportLostPath,
  reportLostSignInPath,
  lostTrackPath,
  lostTrackSignInPath,
  legacyClaimItemId,
  viewForRoute,
  pathForView,
  isRestorableView,
  type PublicRoute,
  type PublicViewName,
} from './utils/publicRoutes';

// FinderView/OwnerView/AgentView/AdminView/PrivacyView/TermsView were all
// statically imported here, which meant every single visitor — including
// someone just landing on the homepage — downloaded the full JS for all
// six screens up front, AdminView (2,500 lines, the single largest
// component in the app) and AgentView (1,175 lines) included, even though
// the overwhelming majority of visitors are Owners/Finders who will never
// touch either. This is a mobile PWA aimed at Kenya, where data cost and
// network speed are real constraints for the target audience — shipping
// ~7,000 lines of view code nobody asked for on first load is exactly the
// kind of thing that quietly kills conversion on a slow connection.
// React.lazy() defers each view's chunk to the moment it's actually
// navigated to; Suspense below supplies a loading state for that instant.
const FinderView = lazy(() => import('./components/FinderView'));
const OwnerView = lazy(() => import('./components/OwnerView'));
const AgentView = lazy(() => import('./components/AgentView'));
const AdminView = lazy(() => import('./components/AdminView'));

const PrivacyView = lazy(() => import('./components/PrivacyView'));
const TermsView = lazy(() => import('./components/TermsView'));
// Batch 13 — the public Help & FAQ surface. Addressable at /help so support can
// hand out one link, and lazy like every other non-home screen.
const HelpView = lazy(() => import('./components/HelpView'));
const NotFoundView = lazy(() => import('./components/NotFoundView'));
const OfflineView = lazy(() => import('./components/OfflineView'));
// Warm the offline overlay chunk while the connection is still available.
// It stays code-split for normal navigation, but is ready when an offline event
// arrives and the browser can no longer fetch a newly requested chunk.
const preloadOfflineView = () => {
  void import('./components/OfflineView').catch(() => {
    // A failed speculative preload is harmless; the lazy boundary retains its
    // normal loading/error behaviour if the user later navigates offline.
  });
};
const CustomerAccountView = lazy(() => import('./components/CustomerAccountView'));
// Phase 7B: the public /item/:id detail page. Lazy like the other non-home
// screens — a visitor landing on the homepage never downloads it.
const PublicItemView = lazy(() => import('./components/PublicItemView'));
// Phase 8.1 public navigation: the single Sign In chooser (Owner/Claimant vs
// Agent) and the public agent journey. Both are lazy like every other
// non-home screen, and both are presentation-only — they hold no credentials
// and delegate to the authentication surfaces that already exist.
const SignInView = lazy(() => import('./components/SignInView'));
const BecomeAgentView = lazy(() => import('./components/BecomeAgentView'));
// Phase 11A: the public "Report a Lost Item" entry point. Lazy like the rest,
// and a thin shell around the EXISTING customer lost-report experience — it
// renders no report form of its own.
const ReportLostView = lazy(() => import('./components/ReportLostView'));
// N3 — the public /activate-email landing page for the emailed customer
// activation link. Lazy like every other non-home screen: a normal visitor
// landing on the homepage never downloads it.
const CustomerActivationView = lazy(() => import('./components/CustomerActivationView'));
// N4 — the AGENT activation landing page. Separate chunk for the same reason:
// an applicant following an emailed agent link is on a completely different
// journey from a customer, and a normal visitor must never download it.
const AgentActivationView = lazy(() => import('./components/AgentActivationView'));
// FJ-02B — account-free private Finder progress page; loaded only from its email link.
const FinderTrackingView = lazy(() => import('./components/FinderTrackingView'));

// Shown for the brief moment a lazy view's chunk is being fetched — kept
// minimal and framework-agnostic (no dependency on any single view's
// styling) since it can appear before any view-specific CSS classes are
// even relevant.
function ViewLoadingFallback() {
  return (
    <div className="flex-grow flex items-center justify-center w-full py-24">
      <Loader2 className="animate-spin text-primary-green" size={28} />
    </div>
  );
}

// Return4me was formerly an `en | sw` product. The runtime language axis is
// gone: there is no language state, no setter and no persistence. The only
// remaining trace is the legacy `return4me.language` key an old session may
// still hold, which the mount effect below clears so a stale value can never
// resurface as UI. English is the only language the product ships.
const LEGACY_LANGUAGE_STORAGE_KEY = 'return4me.language';

export default function App() {
  const [appearancePreference, setAppearancePreference] = useState<AppearancePreference>(
    () => readStoredAppearance(browserAppearanceStorage()),
  );
  const [effectiveAppearance, setEffectiveAppearance] = useState<EffectiveAppearance>(
    () => resolveAppearance(appearancePreference),
  );
  const [currentView, setView] = useState<'home' | 'finder' | 'owner' | 'agent' | 'admin' | 'privacy' | 'terms' | 'help' | 'signin' | 'becomeAgent'>('home');

  // WP4 — a section anchor the next Terms render should land on. The public
  // footer's "Fee Schedule" button opens the Terms page, whose fee schedule is
  // section 4; landing at the top of a long legal document made the reader hunt
  // for the thing they clicked. TermsView is lazy-loaded, so the scroll cannot
  // happen in this handler (the section may not exist yet) — the value is
  // handed to the view, which scrolls once it has mounted. `null` means "no
  // pending anchor".
  const [termsAnchor, setTermsAnchor] = useState<string | null>(null);
  // WP4 follow-up — the anchor is an INTENT, not a setting: it is consumed once
  // and then dropped. TermsView reports back after applying it (or after finding
  // no such section) and this clears it, so a later, ordinary visit to the Terms
  // page — the "Terms of Service" footer link — mounts at the top of the
  // document instead of being thrown back to section 4.
  //
  // The callback identity is stable on purpose: it is an effect dependency in
  // TermsView, and a new function on every App render (App re-renders on the
  // 45s stats/discovery poll) would re-run that effect.
  const clearTermsAnchor = useCallback(() => setTermsAnchor(null), []);

  // English-only. document.documentElement.lang is pinned here (not merely in
  // index.html) so <html lang="en"> is guaranteed, and the stale
  // `return4me.language` preference is removed so it cannot resurface as UI.
  useEffect(() => {
    if (typeof document !== 'undefined') document.documentElement.lang = 'en';
    try { window.localStorage.removeItem(LEGACY_LANGUAGE_STORAGE_KEY); } catch { /* best-effort */ }
  }, []);
  const [categories, setCategories] = useState<any[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState<boolean>(true);
  const [categoriesError, setCategoriesError] = useState<boolean>(false);

  // Appearance stores the user's light/dark/system preference, but only the
  // resolved light/dark value reaches the root. System listeners exist only
  // while preference is system and are cleaned up when that preference changes.
  useEffect(() => {
    persistAppearance(browserAppearanceStorage(), appearancePreference);
    const updateEffectiveAppearance = () => {
      setEffectiveAppearance(resolveAppearance(appearancePreference));
    };
    updateEffectiveAppearance();
    return subscribeToSystemAppearance(appearancePreference, updateEffectiveAppearance);
  }, [appearancePreference]);

  useEffect(() => {
    applyAppearanceMarker(
      typeof document === 'undefined' ? null : document.documentElement,
      effectiveAppearance,
    );
  }, [effectiveAppearance]);
  const [activeAgentsCount, setActiveAgentsCount] = useState<number | null>(null);
  const [recentItems, setRecentItems] = useState<any[]>([]);
  const [recentItemsLoading, setRecentItemsLoading] = useState<boolean>(true);
  const [recentItemsError, setRecentItemsError] = useState<boolean>(false);

  // Minimal customer-account entry point, reachable at /account. Kept as a
  // separate top-level mode so it needs no changes to the Navbar view union
  // or any existing screen.
  const [customerMode, setCustomerMode] = useState<boolean>(
    () => typeof window !== 'undefined' && parsePublicRoute(window.location.pathname, window.location.search).kind === 'account'
  );

  // ---------------------------------------------------------------------------
  // PHASE 7B — PUBLIC ROUTE STATE
  //
  // The single source of truth for "which public URL are we on". `currentView`
  // (below) keeps driving the existing screens exactly as before; `route` only
  // adds the addressable public surfaces (/item/:id, /account, /console,
  // /agent_portal) on top of them. There is deliberately no second navigation
  // system: Navbar clicks, found-item links, the account surface and browser
  // back/forward all funnel through applyRoute/navigate.
  // ---------------------------------------------------------------------------
  const [route, setRoute] = useState<PublicRoute>(() =>
    typeof window === 'undefined'
      ? { kind: 'home' }
      : parsePublicRoute(window.location.pathname, window.location.search)
  );

  // Keep the current route and its in-memory form state mounted while offline.
  // The overlay is removed by the browser online event; Retry is an explicit
  // full-page retry against the same URL.
  const [isOffline, setIsOffline] = useState(
    () => typeof navigator !== 'undefined' && navigator.onLine === false,
  );
  useEffect(() => {
    let idleHandle: number | undefined;
    const idleWindow = window as Window & {
      requestIdleCallback?: (callback: IdleRequestCallback) => number;
      cancelIdleCallback?: (handle: number) => void;
    };
    if (idleWindow.requestIdleCallback) {
      idleHandle = idleWindow.requestIdleCallback(preloadOfflineView);
    } else if (document.readyState === 'complete') {
      idleHandle = window.setTimeout(preloadOfflineView, 0);
    } else {
      window.addEventListener('load', preloadOfflineView, { once: true });
    }
    return () => {
      if (idleHandle !== undefined) {
        if (idleWindow.cancelIdleCallback) idleWindow.cancelIdleCallback(idleHandle);
        else window.clearTimeout(idleHandle);
      }
      window.removeEventListener('load', preloadOfflineView);
    };
  }, []);

  useEffect(() => {
    const handleOffline = () => setIsOffline(true);
    const handleOnline = () => setIsOffline(false);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
    };
  }, []);

  // The item handed from /item/:id's "It's Mine" into the existing claim
  // journey. Null whenever the owner view was entered the old way (Navbar).
  const [claimItem, setClaimItem] = useState<any | null>(null);

  // PHASE 16 — TRACK MY CLAIM INTENT.
  //
  // Track My Claim is now a customer-authenticated action, so a signed-out
  // visitor is routed through the EXISTING /account boundary and returned to
  // /lost. This is the "they asked to track, and are now authenticated" flag
  // OwnerView opens its modal on. It is derived ONLY from the URL
  // (publicRoutes.lostTrackPath, i.e. `?track=1` on the public, read-only /lost
  // page) — it carries no claim id, phone number or credential, and it grants
  // nothing on its own: the session still has to exist, and the server still
  // enforces the boundary on POST /api/claims/lookup.
  const [trackClaimIntent, setTrackClaimIntent] = useState(false);

  /**
   * Applies a location to the app's state. Does not touch history except for
   * the two cases that are themselves redirects (the legacy ?claim= link and
   * /console, both explained below) — callers decide whether to push or replace.
   *
   * `historyState` is the entry's own state (from popstate), used to restore
   * whichever state-driven screen that entry was showing when it was left.
   * `preferredView` lets a caller that is deliberately navigating to a screen
   * override that restoration (e.g. Navbar "Report an item").
   */
  const applyRoute = useCallback(
    (fullPath: string, historyState?: any, preferredView?: PublicViewName) => {
      const qIndex = fullPath.indexOf('?');
      const pathname = qIndex === -1 ? fullPath : fullPath.slice(0, qIndex);
      const search = qIndex === -1 ? '' : fullPath.slice(qIndex);

      // LEGACY COMPATIBILITY: social.ts has already published
      // https://return4me.co.ke/?claim=<itemId> links. Those must keep working,
      // and they must land on the same safe public page as /item/<itemId> —
      // never on an implicit claim or authentication action.
      const legacyItemId = legacyClaimItemId(pathname, search);
      if (legacyItemId) {
        window.history.replaceState(null, '', itemPath(legacyItemId));
        setRoute({ kind: 'item', itemId: legacyItemId });
        setCustomerMode(false);
        return;
      }

      const next = parsePublicRoute(pathname, search);
      setRoute(next);

      // PHASE 16 — read the Track My Claim intent off the URL. It can only ever
      // be true on the public owner/claim page (/lost?track=1); every other
      // route clears it, so navigating anywhere else can never leave a stale
      // "open the track modal" instruction behind.
      let wantsTrack = false;
      try {
        wantsTrack =
          next.kind === 'view' &&
          next.view === 'owner' &&
          new URLSearchParams(search).get('track') === '1';
      } catch {
        wantsTrack = false;
      }
      setTrackClaimIntent(wantsTrack);

      if (next.kind === 'console') {
        // REQUEST 04 — /console IS the admin route, and it stays in the URL.
        //
        // This branch used to rewrite the location to '/' the instant the panel
        // opened ("existing behaviour, preserved verbatim"). That was the bug:
        //   (a) it destroyed the bookmark/refresh target, so a reload always
        //       landed on the homepage; and
        //   (b) under React StrictMode the effect below runs twice in
        //       development — pass 1 rewrote the URL to '/', pass 2 re-read
        //       window.location (now '/'), resolved it to `home`, and replaced
        //       the admin view with the homepage. That is exactly the reported
        //       "/console redirects to the homepage".
        //
        // Nothing about admin authentication or authorization changes here.
        // AdminView renders its own passcode + 2FA gate when there is no token,
        // and every /api/admin route still enforces its own explicit role check
        // server-side (see adminRouteAudit.test.ts). We do NOT redirect to
        // /sign-in here because SignInView has no admin sign-in path — the
        // console's own login gate inside AdminView is the correct entry point.
        setView('admin');
        setCustomerMode(false);
        return;
      }

      if (next.kind === 'account') {
        setCustomerMode(true);
        return;
      }

      setCustomerMode(false);

      if (next.kind === 'notFound') {
        setView('home');
        return;
      }

      const forcedView = viewForRoute(next);
      if (forcedView) {
        setView(forcedView);
        return;
      }

      // The item surface renders from `route` itself; leave the underlying
      // state-driven view alone so Back returns to what the visitor was doing.
      // Phase 11A: /report-lost works the same way — it renders from `route`,
      // and the underlying view is whatever the navigating caller asked for
      // ('owner', so the bar keeps showing the lost-item journey).
      if (next.kind === 'item' || next.kind === 'reportLost') return;

      const remembered = historyState?.r4mView;
      if (isRestorableView(preferredView)) setView(preferredView);
      else if (isRestorableView(remembered)) setView(remembered);
      else setView('home');
    },
    []
  );

  /**
   * Navigates to a public path. The screen being LEFT is recorded on the
   * current history entry, so browser Back restores it (Home → /item/:id →
   * Back lands on Home rather than a bare URL).
   */
  const navigate = useCallback(
    (path: string, view?: PublicViewName) => {
      if (typeof window === 'undefined') return;
      window.history.replaceState(
        { r4mView: view ?? currentView },
        '',
        window.location.pathname + window.location.search
      );
      window.history.pushState({}, '', path);
      applyRoute(path, null, view);
    },
    [applyRoute, currentView]
  );

  // REQUEST 08 — the single "go to a screen" entry point used by every
  // in-content CTA (hero buttons, category explorer, footer links). It keeps
  // the browser URL in step with the screen, so /lost, /found,
  // /become-an-agent and /sign-in are real pages rather than hidden React
  // state. Screens with no dedicated path yet (home, privacy, terms) stay on
  // '/' and are switched in place when we are already there, so no redundant
  // history entry is created.
  const goToView = useCallback(
    (view: PublicViewName) => {
      if (typeof window === 'undefined') return;
      if (view === 'agent') {
        navigate('/agent_portal', 'agent');
        return;
      }
      if (view === 'admin') {
        navigate('/console', 'admin');
        return;
      }
      const target = pathForView(view);
      if (target === '/' && route.kind === 'home') {
        setView(view);
        return;
      }
      navigate(target, view);
    },
    [navigate, route.kind]
  );

  // Expose setView globally for components to route to terms/privacy
  // (scripts/audit-browser.mjs depends on this handle).
  useEffect(() => {
    (window as any).setView = setView;
    return () => {
      delete (window as any).setView;
    };
  }, []);

  // Browser back/forward + the one-time application of the initial location.
  // Applying the initial location here (rather than in a useState initializer)
  // keeps redirect handling — ?claim= → /item/:id — in a single place that every
  // entry point shares. /console is deliberately NOT a redirect any more: it
  // resolves to the console at its own URL (see applyRoute).
  useEffect(() => {
    const onPopState = (event: PopStateEvent) => {
      applyRoute(window.location.pathname + window.location.search, event.state);
    };
    window.addEventListener('popstate', onPopState);
    applyRoute(window.location.pathname + window.location.search, null);
    return () => window.removeEventListener('popstate', onPopState);
  }, [applyRoute]);

  // This is a single-page client-routed app — currentView switches which
  // screen renders, but the URL never changes and nothing ever touched
  // document.title, so every screen (home, report an item, track a claim,
  // agent dashboard, admin panel) showed the identical browser-tab title.
  // Beyond just looking broken with multiple tabs open, screen readers
  // announce document.title on a route/view change as the primary signal
  // that the page changed — with a static title, that announcement never
  // fires, so a screen-reader user gets no confirmation the screen updated
  // at all. Doesn't require a full router to fix.
  useEffect(() => {
    // PHASE 11A: /report-lost renders from `route`, not from `currentView`, so
    // it needs its own title branch — otherwise the reported page would
    // announce whichever screen the visitor happened to arrive from.
    const robots = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
    if (robots) robots.content = route.kind === 'notFound' ? 'noindex, nofollow' : 'index, follow';
    if (route.kind === 'notFound') {
      document.title = 'Page not found | Return4me';
      return;
    }
    if (route.kind === 'reportLost') {
      document.title = 'Report a Lost Item | Return4me';
      return;
    }
    // N3: /activate-email likewise renders from `route`. The title must never
    // include the token — it is a credential, and a document title is exactly
    // the kind of place a credential ends up in history, screenshots and
    // shoulder-surfing.
    if (route.kind === 'finderTracking') {
      document.title = 'Private Found Item Tracking | Return4me';
      return;
    }
    if (route.kind === 'activateEmail') {
      document.title = 'Email Activation | Return4me';
      return;
    }
    // N4: /activate-agent-email is the same contract for the agent link. A
    // generic title, and never the token — a document title is exactly the kind
    // of place a credential ends up in history, screenshots and shoulder-surfing.
    if (route.kind === 'activateAgentEmail') {
      document.title = 'Agent Email Verification | Return4me';
      return;
    }
    const titles: Record<typeof currentView, string> = {
      home: "Return4me | Kenya's Trusted Lost & Found Platform",
      finder: 'Report a Found Item | Return4me',
      owner: 'Find & Claim Your Lost Item | Return4me',
      agent: 'Agent Dashboard | Return4me',
      admin: 'Admin Panel | Return4me',
      privacy: 'Privacy Policy | Return4me',
      terms: 'Terms of Service | Return4me',
      help: 'Help & FAQ | Return4me',
      // Phase 8.1 public navigation screens.
      signin: 'Sign In | Return4me',
      becomeAgent: 'Become an Agent | Return4me',
    };
    document.title = titles[currentView];
  }, [currentView, route.kind]);

  // Token management for Agents & Admins
  const [agentToken, setAgentToken] = useState<string | null>(() => localStorage.getItem('agent_token'));
  const [adminToken, setAdminToken] = useState<string | null>(() => localStorage.getItem('admin_token'));
  const [adminSessionExpired, setAdminSessionExpired] = useState(false);

  // Sync tokens to localStorage
  const handleSetAgentToken = (token: string | null) => {
    setAgentToken(token);
    if (token) {
      localStorage.setItem('agent_token', token);
    } else {
      localStorage.removeItem('agent_token');
    }
  };

  const handleSetAdminToken = (token: string | null) => {
    setAdminToken(token);
    if (token) {
      localStorage.setItem('admin_token', token);
      setAdminSessionExpired(false);
    } else {
      localStorage.removeItem('admin_token');
    }
  };

  // ---------------------------------------------------------------------------
  // PHASE 11B — THE CUSTOMER SESSION IS PART OF THE SITE CHROME TOO.
  //
  // A customer signs in through /account with a one-time code emailed to their
  // verified address, and that session is held server-side and referenced by an
  // httpOnly cookie
  // (services/customerAuth.ts). Because it is NOT a localStorage token, App
  // never knew about it: `token={agentToken}` therefore left a freshly signed-in
  // customer looking at the PUBLIC bar ("Guest" + "Sign In"). This is the single
  // place that resolves it, from the SAME endpoint the account and /report-lost
  // surfaces already use. No second authentication mechanism is introduced.
  // ---------------------------------------------------------------------------
  const [customerSession, setCustomerSession] = useState<{ id: string; full_name?: string; phone?: string } | null>(null);

  const refreshCustomerSession = useCallback(async () => {
    if (typeof window === 'undefined') return null;
    try {
      const res = await fetch('/api/customer/me', { credentials: 'same-origin' });
      if (!res.ok) {
        // 401 and 403 both mean "no live, active customer session" — fail to the
        // signed-out state rather than displaying a session that does not exist.
        setCustomerSession(null);
        return null;
      }
      const data = await res.json().catch(() => null);
      const next = data?.customer ?? null;
      setCustomerSession(next);
      return next;
    } catch {
      setCustomerSession(null);
      return null;
    }
  }, []);

  // Resolve once on load, and again whenever the tab regains focus, so a session
  // that expired or was revoked server-side stops being reflected in the chrome.
  // Focus is a single, user-initiated event — this is not a poll.
  useEffect(() => {
    refreshCustomerSession();
    const onFocus = () => { refreshCustomerSession(); };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [refreshCustomerSession]);

  /**
   * Ends EVERY session the browser holds and returns to the public home page.
   * Before this it cleared only the agent/admin localStorage tokens, so a
   * "Logout" left a live customer cookie behind and the account surface stayed
   * usable — the same confusion the bar already had about customer sessions.
   */
  const logout = () => {
    handleSetAgentToken(null);
    handleSetAdminToken(null);
    if (customerSession) {
      // Server-side revocation: the cookie is httpOnly, so only the server can
      // actually end the session. Best-effort — local state is cleared either
      // way, so the UI never keeps showing a session we are ending.
      fetch('/api/customer/logout', { method: 'POST', credentials: 'same-origin' }).catch(() => {});
    }
    if (typeof window !== 'undefined') {
      // Remove this account's in-tab lost-report draft before another customer
      // can sign in on the same browser tab.
      window.dispatchEvent(new Event('return4me:customer-session-ended'));
    }
    setCustomerSession(null);
    if (typeof window !== 'undefined' && window.location.pathname !== '/') {
      navigate('/', 'home');
    } else {
      setCustomerMode(false);
      setView('home');
    }
  };

  // CATEGORY REFRESH (Phase 16.1 Batch 1A)
  //
  // fetchCategories is deliberately a stable useCallback with an empty dependency
  // array — the same shape fetchRecentItems below already uses — rather than
  // being redefined inline inside the mount-only effect, because it now needs to
  // be callable from a SECOND place: after an Admin category
  // create/update/deactivate/delete succeeds (see onCategoriesChanged on
  // AdminView further down).
  //
  // WHY: it used to be mount-only ("categories rarely change within a single
  // visit"). That is true of the catalogue itself, but NOT of an administrator's
  // own edits: creating a category in the console persisted it correctly and
  // refreshed only the console's own copy, so an admin who then navigated back
  // to the homepage kept the pre-creation list — the new category was missing
  // from the homepage explorer and from the Finder/Owner selects until a full
  // page reload. Recent items had already hit exactly this staleness class and
  // got a refetch; categories are now brought into line.
  //
  // The function body below is UNCHANGED from the mount-only version: same
  // endpoint, same 4-attempt retry, same loading/error handling, same state.
  // `/api/categories` remains the single category source — nothing is cached and
  // no second category list is introduced.
  const fetchCategories = useCallback(async (attempt = 1) => {
    try {
      if (attempt === 1) {
        setCategoriesLoading(true);
        setCategoriesError(false);
      }
      const res = await fetch('/api/categories');
      if (!res.ok) throw new Error(`Failed to fetch categories (status ${res.status})`);
      const data = await res.json();
      setCategories(data);
      setCategoriesError(false);
      setCategoriesLoading(false);
    } catch (err) {
      console.error(`[Attempt ${attempt}/4] Failed to load categories:`, err);
      if (attempt < 4) {
        setTimeout(() => fetchCategories(attempt + 1), 3000);
      } else {
        setCategoriesError(true);
        setCategoriesLoading(false);
      }
    }
  }, []);

  // The agent-count stat stays mount-only: no action covered by this pass
  // changes it.
  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await fetch('/api/stats');
        const data = await res.json();
        setActiveAgentsCount(data.activeAgentsCount);
      } catch (err) {
        console.error('Failed to load stats:', err);
      }
    };
    fetchCategories();
    fetchStats();
  }, [fetchCategories]);

  // RECENT ITEMS — fetchRecentItems is deliberately a single stable
  // function (via useCallback with an empty dependency array) rather than
  // being redefined inline inside a mount-only effect, because it now
  // needs to be called from three different places: once at mount, once
  // every time the user navigates back to the home view, and once every
  // 45 seconds while the home view is on screen. A previous visitor could
  // otherwise report an item, have it verified by an Agent, return to the
  // homepage, and still see the stale empty/old list from before — the
  // exact bug this fixes.
  //
  // isFetchingRecentItemsRef prevents overlapping requests (e.g. the
  // manual Refresh button clicked while a poll is already in flight), and
  // the AbortController ensures a request that's still in flight when the
  // component unmounts (or a newer request supersedes it) never calls
  // setState on an unmounted/stale render — no memory leak, no "Can't
  // perform a React state update on an unmounted component" warning, and
  // no risk of a slow, superseded response overwriting a newer one.
  const isFetchingRecentItemsRef = useRef(false);
  const recentItemsAbortRef = useRef<AbortController | null>(null);
  // WP4 — has a list ever reached the screen? While it has not, a refresh SHOULD
  // show the skeleton (there is nothing else to show). Once it has, a refresh is
  // an update, not a page load.
  const recentItemsHaveRenderedRef = useRef(false);

  const fetchRecentItems = useCallback(async (options?: { background?: boolean }) => {
    if (isFetchingRecentItemsRef.current) return;
    isFetchingRecentItemsRef.current = true;

    // WP4 — the 45s poll is a BACKGROUND refresh. It used to call the same code
    // path as the first load, so every 45 seconds the four recent-item cards
    // were torn down and replaced by the skeleton (a visible flash on a page the
    // visitor may be reading), and one failed poll while offline replaced them
    // with the error card. A background refresh now leaves the current list
    // visible: on success it updates it in place, on failure it changes nothing.
    // First load, return-to-home and the explicit "Try Again" retry are still
    // foreground, so the skeleton/error states still appear when they should.
    const background = options?.background === true && recentItemsHaveRenderedRef.current;

    recentItemsAbortRef.current?.abort();
    const controller = new AbortController();
    recentItemsAbortRef.current = controller;

    try {
      if (!background) {
        setRecentItemsLoading(true);
        setRecentItemsError(false);
      }
      const res = await fetch('/api/items/search', { signal: controller.signal });
      if (!res.ok) throw new Error('Failed to fetch recent items');
      const data = await res.json();
      if (controller.signal.aborted) return;
      // Keep the complete privacy-masked public result set in memory. The homepage
      // marketplace applies county/category/sub-county filters and paginates the
      // rendered cards locally, so the public search is fetched only once per poll.
      const sorted = data.sort((a: any, b: any) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
      setRecentItems(sorted);
      recentItemsHaveRenderedRef.current = true;
    } catch (err: any) {
      if (err?.name === 'AbortError') return; // superseded by a newer request or unmount — not a real failure
      console.error('Failed to load recent items:', err);
      if (!background) setRecentItemsError(true);
    } finally {
      if (!controller.signal.aborted) {
        setRecentItemsLoading(false);
      }
      isFetchingRecentItemsRef.current = false;
    }
  }, []);

  // Initial load.
  useEffect(() => {
    fetchRecentItems();
    return () => {
      recentItemsAbortRef.current?.abort();
      // GROUP A — aborting a request must also release the in-flight guard.
      // In-flight work and the guard are one piece of state: once this request
      // is aborted, nothing is in flight, so the next call must be allowed to
      // start. Without this, a setup→cleanup→setup cycle (React StrictMode in
      // development, or any remount that re-runs this effect) aborted the first
      // request and then hit `isFetchingRecentItemsRef` still `true`, so the
      // retry returned immediately and the homepage kept its loading skeleton
      // forever. Production behaviour is unchanged: on unmount the ref dies
      // with the component, so the reset is invisible there.
      isFetchingRecentItemsRef.current = false;
    };
  }, [fetchRecentItems]);

  // Refetch every time the user navigates back to the home view — covers
  // returning from Finder (after reporting), Owner, Agent, or Admin. Also
  // polls every 45s while home stays on screen, so an item verified by an
  // Agent while someone is just sitting on the homepage still shows up
  // without them needing to navigate away and back.
  useEffect(() => {
    if (currentView !== 'home') return;
    fetchRecentItems();
    const intervalId = setInterval(() => fetchRecentItems({ background: true }), 45000);
    return () => clearInterval(intervalId);
  }, [currentView, fetchRecentItems]);

  // ---------------------------------------------------------------------------
  // PART B — THE SHELL BOUNDARY (public site shell vs authenticated dashboard)
  //
  // App used to render ONE shell for the whole application: the public <Navbar>
  // + <main> + public <footer>. Every authenticated surface therefore rendered
  // INSIDE the public shell, so someone signed in and working in a dashboard was
  // still shown the five public destinations (Home · I Lost Something · I Found
  // Something · Become an Agent · Sign In) and the fixed mobile bottom tab bar.
  // Phase 11B only made that public bar session-aware ("My Account" + sign out);
  // it never created a boundary. A session-aware public bar is still a PUBLIC
  // bar, which is why the complaint persisted.
  //
  // The boundary is decided by a LIVE SESSION, not merely by which view is
  // selected:
  //   · /account (customerMode) is always an authenticated surface;
  //   · /agent_portal is a dashboard only once an agent token exists — WITHOUT
  //     one it is the public agent sign-in/registration page, which must keep
  //     public navigation;
  //   · /console is a dashboard only once an admin token exists — without one it
  //     is the public admin authentication gate.
  //
  // OwnerView (/lost) is deliberately NOT an authenticated dashboard: it is the
  // PUBLIC search/claim journey reachable by anyone from "I Lost Something". The
  // authenticated claimant dashboard is /account. Keeping OwnerView in the
  // public shell is required, not an oversight.
  //
  // The public Navbar is NOT MOUNTED on dashboard surfaces (not hidden with
  // CSS): no public destinations, no nav handlers and no mobile tab bar exist
  // while someone is inside a dashboard.
  // ---------------------------------------------------------------------------
  const dashboardSurface: DashboardSurface | null = customerMode
    ? 'account'
    : currentView === 'agent' && agentToken
      ? 'agent'
      : currentView === 'admin' && adminToken
        ? 'admin'
        : null;

  // StaffAuth is a full-bleed entry surface. Keep the public navigation and
  // footer off the signed-out staff routes; authenticated dashboards continue
  // through DashboardShell above and are unaffected.
  const staffAuthEntry = !customerMode
    && ((currentView === 'agent' && !agentToken) || (currentView === 'admin' && !adminToken));

  // Support boards (Help, Privacy, Terms, activation, 404 and offline) draw
  // the shared public header but no shared footer. Their own .wrap content owns
  // its width and gutters; ErrorBoundary uses the same no-footer support frame.
  const supportPageActive = !customerMode && (
    ['help', 'privacy', 'terms'].includes(currentView) ||
    route.kind === 'activateEmail' ||
    route.kind === 'activateAgentEmail' ||
    route.kind === 'notFound' ||
    isOffline
  );

  // GROUP B — THE ARTBOARD-BLEED SURFACES.
  // Home was the first page ported to its approved artboard (Group A); Browse
  // (/lost) and the public item detail page (/item/:id) are the second group.
  // Those three pages render their own full-bleed `.wrap` grid, so the shared
  // public <main> must not frame them in the bordered `max-w-7xl` column the
  // artboards do not draw, and must not keep the mobile tab bar's bottom padding
  // under an artboard footer.
  //
  // GROUP C v2 adds the found-item report (/found, `currentView === 'finder'`):
  // the ReportFound artboards are also full-bleed — their card sits in a plain
  // `.wrap` at the viewport's centre, with no 1px frame and no `shadow-sm` column
  // edge — and the two 1px `border-x` edges were what shifted the whole page 0.5px
  // at 1440 and pushed the mobile card 1px inside the drawing's gutter. This is a
  // FRAME change only: the page still paints its own background, `max-width` and
  // gutters, and nothing about the wizard moves.
  // GROUP D adds the public agent journey (`/become-an-agent`): the BecomeAgent
  // artboard is a full-bleed `.wrap` page too. Its own sections own the width and
  // the gutters, and at <768px the shared frame's `pb-24` sat between the page and
  // the footer the drawing ends on (measured: +96px at 390 on an otherwise
  // matching page), while at 1440 the `max-w-7xl` column narrowed the drawn
  // 1280px `.wrap` by its two 1px edges.
  const artboardBleed = !customerMode
    && (staffAuthEntry || supportPageActive || currentView === 'home' || currentView === 'owner' || currentView === 'finder' || currentView === 'becomeAgent' || route.kind === 'item');

  // A safe, display-only label for the dashboard shell's identity chip.
  //   · admin   — reuses the SAME helper AdminView already uses; it reads only
  //               the username/userId claim and can never return the token. The
  //               drawn console band shows `username · role admin`, so the role
  //               claim is appended when the session carries one (still
  //               display-only — every /api/admin route re-checks the role).
  //   · account — the customer's own name from the server session;
  //   · agent   — no trustworthy label exists at this level, so the generic
  //               word is used rather than inventing an identity.
  const dashboardIdentityLabel = dashboardSurface === 'admin'
    ? (() => {
        const identity = readAdminSessionIdentity(adminToken);
        const label = adminIdentityLabel(identity);
        return identity.role ? `${label} · role ${identity.role}` : label;
      })()
    : dashboardSurface === 'account'
      /* PHASE 16 — no fallback label. /account renders whether or not a session
         exists (that is how the sign-in gate can live inside it), so a
         placeholder here made the shell's identity chip read "My Account" to a
         visitor who has no account session. With no session there is simply no
         identity to display, and the shell renders none. */
      ? customerSession?.full_name
      : dashboardSurface === 'agent'
        ? ('Agent')
        : undefined;

  // The ONE customer-account surface, extracted so it renders in the dashboard
  // shell below. Every callback is unchanged from the previous inline version.
  const accountSurface = (
    <ErrorBoundary fallbackTitle="Account Page Crash">
      <CustomerAccountView
        appearance={appearancePreference}
        setAppearance={setAppearancePreference}
        onExit={() => {
          navigate('/', 'home');
        }}
        /* Phase 9C: a possible match opens the public /item/:id page,
           which is where the EXISTING "It's Mine" ownership journey
           begins. The matcher never becomes a second claim path. */
        onOpenItem={(itemId) => navigate(itemPath(itemId), 'home')}
        onAuthenticated={() => {
          // Return the visitor to the item they pressed "It's Mine" on,
          // so the journey continues instead of dead-ending on the
          // dashboard. The destination is validated in publicRoutes.ts
          // (internal app-owned paths only — never an open redirect).
          //
          // PHASE 11A: the same mechanism returns a lost reporter to
          // /report-lost, where the reporting experience is waiting.
          //
          // PHASE 11B: the customer now holds a live cookie session, so
          // re-resolve it here and the chrome switches out of its
          // public "Guest"/"Sign In" state immediately — no page reload.
          refreshCustomerSession();
          if (route.kind === 'account' && route.next) {
            // PHASE 16 — the Track My Claim return. The visitor asked to track a
            // claim, was sent through this boundary, and now holds a live
            // session; send them back to the owner journey with the ?track=1
            // intent so OwnerView opens the modal they asked for.
            if (route.next === lostTrackPath()) {
              navigate(route.next, 'owner');
            } else {
              navigate(route.next, route.next === reportLostPath() ? 'owner' : 'home');
            }
          }
        }}
        /* PHASE 11B: signing out — or being rejected with 401 inside the
           dashboard — must clear the shell's session state as well, or the
           chrome would keep advertising a session the server has ended. */
        onSessionEnded={() => setCustomerSession(null)}
      />
    </ErrorBoundary>
  );

  // Reuse one AgentView element across the signed-out and authenticated
  // layouts. This keeps both paths on the same handlers and App-owned category
  // source without mounting duplicate implementations in separate branches.
  const agentViewElement = (
    <AgentView
      token={agentToken}
      setToken={handleSetAgentToken}
      categories={categories}
      refreshCategories={fetchCategories}
    />
  );

  // Authenticated surfaces get their own shell. Nothing below this line is the
  // public site: the public Navbar/footer are not rendered here at all.
  if (dashboardSurface) {
    return (
      <DashboardShell
        appearance={appearancePreference}
        setAppearance={setAppearancePreference}
        surface={dashboardSurface}
        identityLabel={dashboardIdentityLabel}
        /* PHASE 16 — the shell must not advertise a session that does not exist.
           The agent/admin dashboards only mount with a token, so they are always
           signed in; /account is the one surface that also renders the signed-out
           gate, and it passes the real answer. */
        signedIn={dashboardSurface !== 'account' || Boolean(customerSession)}
        onExitSite={() => navigate('/', 'home')}
        onSignOut={logout}
      >
        <Suspense fallback={<ViewLoadingFallback />}>
          {dashboardSurface === 'account' && <R4mPage page="account" className="r4m-customer-account-page"><div className="r4m-account-content">{accountSurface}</div></R4mPage>}

          {dashboardSurface === 'agent' && (
            /* PHASE 16.1 BATCH 3 (H-1 / M-6) — the App-level category source and
               its existing refresh callback, so AgentView no longer keeps a
               second, unrefreshed copy of /api/categories. */
            <R4mPage page="agent" className="r4m-agent-portal-page">
              <div className="rv w-full">
                {agentViewElement}
              </div>
            </R4mPage>
          )}

          {dashboardSurface === 'admin' && (
            <R4mPage page="admin" className="r4m-admin-console-page">
              <ErrorBoundary fallbackTitle="Admin Panel Crash">
                <AdminView token={adminToken} setToken={handleSetAdminToken} onCategoriesChanged={fetchCategories} onSessionExpired={() => setAdminSessionExpired(true)} />
              </ErrorBoundary>
            </R4mPage>
          )}
        </Suspense>
      </DashboardShell>
    );
  }

  // GROUP D — THE AUTH ARTBOARD IS A FULL-BLEED SPLIT PAGE.
  // The drawing carries no site header, no footer and no framed column: the logo
  // sits on the photo half, that half is 100vh and the form half is centred in
  // the rest of the viewport. Rendering this route inside the public shell put
  // the navbar, the footer and the bordered `max-w-7xl` grid around it, which is
  // why the page measured ~1679px against a 900px drawing. So it renders here,
  // before the shell, still under the `r4m-public-signin-page` root the entry
  // overrides key off. Every other public route keeps its chrome unchanged.
  if (currentView === 'signin') {
    return (
      <Suspense fallback={<ViewLoadingFallback />}>
        <R4mPage page="auth" className="r4m-public-signin-page">
          <SignInView
            onOwnerSignIn={() => navigate('/account', 'home')}
            onAgentSignIn={() => navigate('/agent_portal', 'agent')}
            onBecomeAgent={() => goToView('becomeAgent')}
          />
        </R4mPage>
      </Suspense>
    );
  }

  return (
    <R4mPage page="shell" className="r4m-mockup-app min-h-screen text-[var(--appearance-text-primary)] flex flex-col antialiased">
      {/* WP4 — SKIP TO MAIN CONTENT.
          The public shell puts the five-destination Navbar (plus its fixed mobile
          tab bar) ahead of every page in DOM order, so a keyboard or switch user
          had to step through the whole bar on each page before reaching the
          content, and a screen reader announced it before anything else. This is
          the standard bypass: it is `sr-only` until it receives focus, then
          becomes a normal 44px-high control at the top-left (never hidden with
          `display: none`, which would make it unfocusable), and it targets the
          ONE public <main> below. That <main> carries `tabIndex={-1}` so focus
          actually LANDS there — a fragment target that is not focusable leaves
          focus on the link in several browsers, which silently defeats the
          bypass. `z-[100]` keeps it above the Navbar; the colours are theme
          tokens, so it is legible in both appearances. */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:flex focus:min-h-[44px] focus:items-center focus:rounded-md focus:bg-primary-green focus:px-4 focus:py-2 focus:text-body focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>

      {/* Global Brand Navbar */}
      {(!staffAuthEntry || isOffline) && (<PublicNav
        appearance={appearancePreference}
        setAppearance={setAppearancePreference}
        currentView={currentView}
        setView={setView}
        /* PHASE 11B: an admin session no longer evaporates the moment the
           console is left. `agentToken || adminToken` keeps whichever
           token-backed session is genuinely live, on every surface — before
           this, adminToken was only passed while currentView === 'admin', so
           navigating away reverted the bar to the public "Guest" state. */
        token={agentToken || adminToken}
        logout={logout}
        isAccountView={customerMode}
        /* The customer session is a cookie, so App resolves it and reports the
           answer here; `isAccountView` alone cannot express "signed in". */
        accountSignedIn={Boolean(customerSession)}
        onOpenAccount={() => {
          // Existing entry point, now addressable. Pushed (not replaced) so
          // browser Back returns the visitor to where they were.
          navigate('/account', 'home');
        }}
        onNavigate={(view) => goToView(view)}
        onRegisterAgent={() => navigate('/agent_portal', 'agent')}
        onReportLost={() => navigate(reportLostPath(), 'owner')}
        /* The artboard's second destination: the public browse-found-items
           journey, addressable at /lost exactly like every other nav target. */
        onBrowseFound={() => navigate('/lost', 'owner')}
        isReportLostView={route.kind === 'reportLost'}
        /* GROUP D — the BecomeAgent artboard draws no appearance control in its
           nav, so this route is the one place the app's own control is not
           printed. Everything else about the nav is the board's. */
        showAppearanceControl={currentView !== 'becomeAgent'}
      />)}

      {/* Main Content Area — ARTBOARD PORT (Group A: Home; Group B: Browse and
          the item detail page). The public page grid (`max-w-7xl border-x
          shadow-sm`) framed every public page in a bordered column, which the
          artboards do not draw: those pages are full-bleed `.wrap` with their own
          panels. The framed grid is kept for the routes whose groups have not
          landed yet, so nothing changes for them until their own port does. The
          same switch drops the mobile tab bar's bottom padding on those pages,
          because their own artboard footer already ends the page. */}
      <main id="main-content" tabIndex={-1} className={`flex-grow flex flex-col md:flex-row w-full mx-auto bg-[var(--appearance-surface)] text-[var(--appearance-text-primary)] ${artboardBleed ? 'pb-0' : 'pb-24 md:pb-0'} focus:outline-none ${currentView === 'becomeAgent' ? 'r4m-become-agent-shell' : ''} ${artboardBleed ? '' : 'max-w-7xl border-x border-[var(--appearance-border)] shadow-sm'}`}>
        
        {/* FEATURE WORKSPACE ROUTING */}
        {/* Only one of these views ever renders at a time (mutually exclusive
            on currentView), so a single Suspense boundary around all of
            them is sufficient — it only ever needs to cover whichever one
            chunk is currently being fetched. HomeView is statically imported
            (landing page — must paint instantly), the rest are lazy. */}
        {route.kind === 'notFound' ? (
          <ErrorBoundary fallbackTitle="Page Not Found">
            <Suspense fallback={<ViewLoadingFallback />}>
              <R4mPage page="support" className="r4m-support-page">
                <NotFoundView
                  onHome={() => navigate('/', 'home')}
                  onBrowseFound={() => navigate('/lost', 'owner')}
                />
              </R4mPage>
            </Suspense>
          </ErrorBoundary>
        ) : route.kind === 'finderTracking' ? (
          /* FJ-02B — public shell, no account required. The component reads the
             bearer token from the URL fragment and never puts it in route state. */
          <ErrorBoundary fallbackTitle="Private Tracking Page Crash">
            <Suspense fallback={<ViewLoadingFallback />}>
              <R4mPage page="report-found" className="r4m-report-found-page"><FinderTrackingView /></R4mPage>
            </Suspense>
          </ErrorBoundary>
        ) : route.kind === 'item' ? (
          /* PHASE 7B — PUBLIC ITEM DETAIL. Rendered from the URL alone, so
             direct navigation, refresh, bookmarking, sharing and the legacy
             ?claim= link all work. */
          <ErrorBoundary fallbackTitle="Item Page Crash">
            <Suspense fallback={<ViewLoadingFallback />}>
              <PublicItemView
                itemId={route.itemId}
                categories={categories}
                /* GROUP B — the breadcrumb's first crumb and the "Browse found
                   items" buttons name the found-item DISCOVERY surface, which is
                   /lost. They used to navigate to the homepage, which no longer
                   holds the search the visitor came from. Same `navigate`, correct
                   destination. */
                onBack={() => navigate('/lost', 'owner')}
                onContinueClaim={(item) => {
                  // Authenticated visitor: carry the SAME masked public item
                  // into the existing claim journey (the item id is preserved
                  // through the URL all the way to here).
                  setClaimItem(item);
                  navigate('/', 'owner');
                }}
                onRequireAuth={() => {
                  // NOT authenticated: stop at the existing customer
                  // authentication boundary, remembering where to come back to.
                  // No claim, payment or private data is reachable before it.
                  navigate(accountPath(itemPath(route.itemId)), 'home');
                }}
              />
            </Suspense>
          </ErrorBoundary>
        ) : route.kind === 'reportLost' ? (
          /* PHASE 11A — PUBLIC LOST-REPORT ENTRY POINT. Rendered from the URL
             alone, so /report-lost is linkable, bookmarkable and refresh-safe.
             The page itself resolves the customer session and either renders
             the EXISTING LostReportsSection or hands off to the existing
             /account authentication boundary with a validated return path. */
          <ErrorBoundary fallbackTitle="Lost Report Crash">
            <Suspense fallback={<ViewLoadingFallback />}>
              <R4mPage page="report-lost" className="r4m-report-lost-page">
                <div className="r4m-public-report-shell">
                <ReportLostView
                  onSignIn={() => navigate(reportLostSignInPath(), 'owner')}
                  onOpenItem={(itemId) => navigate(itemPath(itemId), 'owner')}
                  onBrowseFound={() => navigate('/lost', 'owner')}
                  /* GROUP C — the artboard's success panel offers the customer's
                     own account, the same destination the navbar's account link
                     uses. No new route and no new state. */
                  onOpenAccount={() => navigate('/account', 'owner')}
                />
                </div>
              </R4mPage>
            </Suspense>
          </ErrorBoundary>
        ) : route.kind === 'activateEmail' ? (
          /* N3 — PUBLIC EMAIL-ACTIVATION LANDING PAGE. Rendered from the URL
             alone and inside the PUBLIC shell, because the person following the
             emailed link has, by definition, no session yet: mounting it in the
             dashboard shell would hide the very person who most needs to see it.
             Only `hasToken` crosses this boundary — the token VALUE never leaves
             window.location, so it is not in the route, not in React state and
             not in anything App could re-render or push into history. */
          <ErrorBoundary fallbackTitle="Activation Page Crash">
            <Suspense fallback={<ViewLoadingFallback />}>
              <R4mPage page="support" className="r4m-customer-activation-page r4m-support-page">
              <CustomerActivationView
                hasToken={route.hasToken}
                onSignIn={() => navigate(accountPath(), 'home')}
                onExit={() => navigate('/', 'home')}
              />
              </R4mPage>
            </Suspense>
          </ErrorBoundary>
        ) : route.kind === 'activateAgentEmail' ? (
          /* N4 — PUBLIC AGENT EMAIL-ACTIVATION LANDING PAGE. Rendered from the
             URL alone and inside the PUBLIC shell, for the same reason as the
             customer activation page: the applicant following the emailed link
             has no session by definition, and mounting this in the dashboard
             shell would hide the very person who most needs to see it.

             Only `hasToken` crosses this boundary. The token VALUE never leaves
             window.location — it is not in the route, not in React state, and
             not in anything App could re-render, log or push into history. */
          <ErrorBoundary fallbackTitle="Agent Activation Page Crash">
            <Suspense fallback={<ViewLoadingFallback />}>
              <R4mPage page="support" className="r4m-agent-activation-page r4m-support-page">
              <AgentActivationView
                hasToken={route.hasToken}
                onSignIn={() => navigate(pathForView('agent'), 'agent')}
                onExit={() => navigate('/', 'home')}
              />
              </R4mPage>
            </Suspense>
          </ErrorBoundary>
        ) : (
        <Suspense fallback={<ViewLoadingFallback />}>
          {currentView === 'home' && (
            <HomeView
              setView={goToView}
              categories={categories}
              /* App still owns the live category request state, but the homepage
                 no longer renders the category-discovery section that consumed
                 its loading/error flags; FinderView and OwnerView below still
                 receive them unchanged. */
              activeAgentsCount={activeAgentsCount}
              recentItems={recentItems}
              recentItemsLoading={recentItemsLoading}
              recentItemsError={recentItemsError}
              /* Batch 4 — the discovery section's "Try Again" control. This is
                 the SAME fetchRecentItems used on mount, on return-to-home and
                 on the 45s poll; passing it is additive wiring only. No second
                 request, no change to the polling, abort or overlap guards.
                 It is wrapped, not passed bare, because the retry is a
                 FOREGROUND load (WP4): the visitor asked for it, so the
                 skeleton may show, and it must not receive a click event as the
                 background option. */
              onRetryRecentItems={() => { void fetchRecentItems(); }}
              onOpenItem={(itemId: string) => navigate(itemPath(itemId), 'home')}
            />
          )}

          {currentView === 'finder' && (
            <R4mPage page="report-found" className="r4m-report-found-page">
              <div className="r4m-public-finder-page">
              <FinderView
                categories={categories}
                categoriesLoading={categoriesLoading}
                categoriesError={categoriesError}
              />
              </div>
            </R4mPage>
          )}

          {currentView === 'owner' && (
            /* GROUP B — the browse page draws its own full-bleed `.wrap` grid
               (Browse artboard), so it no longer sits inside the legacy
               `r4m-public-browse-page` padding box, whose `max-width: 1216px`
               and 32px gutters fought the artboard's 1280px wrap. */
            <div className="w-full">
              <OwnerView
                categories={categories}
                categoriesLoading={categoriesLoading}
                categoriesError={categoriesError}
                /* Phase 7B: opens the public /item/:id page from a search
                   result, and lets /item/:id hand an item into this same claim
                   journey without rebuilding the claim flow. */
                onOpenItem={(itemId: string) => navigate(itemPath(itemId), 'owner')}
                initialClaimItem={claimItem}
                /* PHASE 11A: the lost-reporting entry point. This is what makes
                   the public "I Lost Something" journey actually offer a way to
                   report a loss, instead of only the claim/search journey. */
                onReportLost={() => navigate(reportLostPath(), 'owner')}
                /* PHASE 16 — Track My Claim authentication boundary. Both values
                   come from the ONE customer session App already resolves from
                   GET /api/customer/me; a signed-out visitor is handed to the
                   existing /account boundary with a validated return to this
                   page, and comes back with Track My Claim already open. No
                   second session mechanism is created here. */
                isSignedIn={Boolean(customerSession)}
                onRequireTrackSignIn={() => navigate(lostTrackSignInPath(), 'owner')}
                trackIntent={trackClaimIntent}
              />
            </div>
          )}

          {currentView === 'agent' && (
            <R4mPage page={agentToken ? "agent" : "staff-auth"} className={agentToken ? "r4m-agent-portal-page" : "r4m-staff-auth-agent-page"}>
              {/* PHASE 16.1 BATCH 3 (H-1 / M-6) — same App-level category source
                  as the dashboard render site above (both sites must agree). */}
              {!agentToken ? (
                <div className="r4m-agent-staff-auth-shell">
                  <section className="r4m-agent-staff-auth-left" aria-label="Agent sign-in information">
                    <a href="/" className="r4m-agent-staff-auth-brand" aria-label="Return4me home">
                      <img src="/assets/logo_wordmark_transparent.png" alt="Return4me" />
                    </a>
                    <div className="r4m-agent-staff-auth-hero">
                      <h1>Agent sign-in</h1>
                      <p>Hold items safely, confirm drop-offs and handovers, and track what you have earned.</p>
                    </div>
                  </section>
                  <section className="r4m-agent-staff-auth-right" aria-label="Agent account access">
                    <div className="rv r4m-agent-staff-auth-card">
                      {agentViewElement}
                    </div>
                  </section>
                </div>
              ) : (
                <AgentView
                  token={agentToken}
                  setToken={handleSetAgentToken}
                  categories={categories}
                  refreshCategories={fetchCategories}
                />
              )}
            </R4mPage>
          )}

          {currentView === 'admin' && (
            <div className="w-full p-4 sm:p-8">
              <ErrorBoundary fallbackTitle="Admin Panel Crash">
                <AdminView token={adminToken} setToken={handleSetAdminToken} onCategoriesChanged={fetchCategories} sessionExpired={adminSessionExpired} onSessionExpired={() => setAdminSessionExpired(true)} onDismissSessionExpired={() => setAdminSessionExpired(false)} />
              </ErrorBoundary>
            </div>
          )}

          {/* Phase 8.1 — the public Sign In route. GROUP D moved it out of this
              shell (see the `currentView === 'signin'` branch above): the drawn
              auth artboard is a full-bleed split page with no header and no
              footer, so it renders before the public chrome instead of inside
              it. Its callbacks still hand off to the existing authentication
              surfaces (/account for Owner/Claimant, /agent_portal for Agent),
              so no authentication mechanism is duplicated or replaced. */}

          {/* Phase 8.1 — the public agent journey. It explains the role and
              leads to the EXISTING agent sign-in/registration inside
              /agent_portal: no second registration flow, no invented figures. */}
          {currentView === 'becomeAgent' && (
            <R4mPage page="become-agent" className="w-full">
              {/* GROUP D — the artboard is the page: its own `.wrap` sections own the
                  width and the gutters, so the shell adds no padding of its own (the
                  `p-4 sm:p-8` wrapper this replaced pushed every section 32px in and
                  made the page taller than the drawing at both widths). The shared
                  public footer below is the real one the drawing asks for. */}
              <BecomeAgentView onContinueToAgentPortal={() => navigate('/agent_portal', 'agent')} />
            </R4mPage>
          )}

          {currentView === 'privacy' && (
            <R4mPage page="support" className="r4m-public-legal-page r4m-support-page w-full">
              <PrivacyView setView={setView} />
            </R4mPage>
          )}

          {currentView === 'terms' && (
            <R4mPage page="support" className="r4m-public-legal-page r4m-support-page w-full">
              <TermsView setView={setView} anchor={termsAnchor} onAnchorApplied={clearTermsAnchor} />
            </R4mPage>
          )}

          {/* Batch 13 — the public Help & FAQ surface. It is rendered only when
              the visitor really is on /help (or picked the footer/drawer entry),
              and it is routed through goToView so the URL stays on /help. */}
          {currentView === 'help' && (
            <R4mPage page="support" className="r4m-public-legal-page r4m-support-page w-full">
              <ErrorBoundary fallbackTitle="Support Page Crash">
                <HelpView setView={goToView} />
              </ErrorBoundary>
            </R4mPage>
          )}
        </Suspense>
        )}

      </main>

      {/* GROUP B — the item detail artboard draws NO footer: the page ends with
          the item's own small print and reserves 100px of breathing room, so the
          shared public footer is not rendered on /item/:id. Every other public
          route keeps it.
          GROUP C — the same is true of the two reporting artboards: ReportLost
          ends with the wizard card and its own footer row, and ReportFound ends
          with the form card (or the drop-off panel). Both drawings reserve their
          own bottom space and draw no site footer, so /report-lost and /found
          follow /item/:id here. The reason, the mechanism and the disclosure cost
          are identical — the Terms/Privacy links stay one nav step away on every
          other public page. */}
      {isOffline && (
        <ErrorBoundary fallbackTitle="Offline">
          <Suspense fallback={<ViewLoadingFallback />}>
            <R4mPage page="support" className="r4m-support-page r4m-support-offline-overlay">
              <OfflineView onRetry={() => window.location.reload()} />
            </R4mPage>
          </Suspense>
        </ErrorBoundary>
      )}

      {!supportPageActive
        && !isOffline
        && !staffAuthEntry
        && route.kind !== 'item'
        && route.kind !== 'reportLost'
        && route.kind !== 'notFound'
        && !(route.kind === 'view' && route.view === 'finder') && (
        <PublicFooter
          /* GROUP B — the browse page draws its own compact artboard footer. */
          compact={currentView === 'owner'}
          /* GROUP D — the BecomeAgent artboard draws its own partner footer. */
          agentPartner={currentView === 'becomeAgent'}
        onNavigate={goToView}
        onPrivacy={() => setView('privacy')}
        onTerms={() => setView('terms')}
        onFeeSchedule={() => {
          if (currentView === 'terms' && typeof document !== 'undefined') {
            const target = document.getElementById('fee-schedule');
            target?.scrollIntoView({
              block: 'start',
              behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
            });
            return;
          }
          setTermsAnchor('fee-schedule');
          setView('terms');
        }}
        onReportLost={() => navigate(reportLostPath(), 'owner')}
        />
      )}
    </R4mPage>
  );
}
