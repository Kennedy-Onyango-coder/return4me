import React, { useState, useEffect } from 'react';
import { translations } from '../types';
import { LogOut } from 'lucide-react';
import AppearanceControl from './AppearanceControl';
import { ICON_SIZE } from './ui/iconSize';
import type { AppearancePreference } from '../utils/appearancePreference';

interface NavbarProps {
  appearance: AppearancePreference;
  setAppearance: (appearance: AppearancePreference) => void;
  currentView: 'home' | 'finder' | 'owner' | 'agent' | 'admin' | 'terms' | 'privacy' | 'help' | 'signin' | 'becomeAgent';
  setView: (view: 'home' | 'finder' | 'owner' | 'agent' | 'admin' | 'terms' | 'privacy' | 'help' | 'signin' | 'becomeAgent') => void;
  token: string | null;
  logout: () => void;
  /** True while the Account/dashboard surface is showing (Phase 2). Kept as a
   *  separate flag rather than a member of the `currentView` union so the
   *  account surface does not widen every view's prop types. */
  isAccountView?: boolean;
  /**
   * True when a live CUSTOMER session exists. A customer session is a
   * server-side cookie (services/customerAuth.ts), NOT a localStorage token, so
   * App resolves it from GET /api/customer/me and passes the answer down. It is
   * deliberately separate from `token` (agent/admin): the bar must reflect
   * whichever session is actually live, and a signed-in customer must never be
   * shown the public "Sign in" state again.
   */
  accountSignedIn?: boolean;
  /** Opens the Account/dashboard surface. */
  onOpenAccount?: () => void;
  /** Preferred handler for normal navigation when supplied; lets the app exit
   *  the account surface on any nav click. Falls back to setView. */
  onNavigate?: (view: 'home' | 'finder' | 'owner' | 'agent' | 'admin' | 'terms' | 'privacy' | 'help' | 'signin' | 'becomeAgent') => void;
  onRegisterAgent?: () => void;
  onReportLost?: () => void;
  /** Opens the public browse-found-items journey (OwnerView at /lost). The
   *  artboard's second destination; falls back to the owner view. */
  onBrowseFound?: () => void;
  isReportLostView?: boolean;
  /** Move the live appearance control into the BecomeAgent hero action group. */
  showAppearanceControl?: boolean;
}

// PHASE 8.1 — PUBLIC NAVIGATION IA
// The unauthenticated public destinations are exactly the artboard's five:
//   Home · Browse found items · I Lost Something · I Found Something · Become an
//   Agent, plus the session-aware account control in `.acts`.
// "Agent Portal" is deliberately NOT a public destination. Agent ACCESS is
// unchanged and still lives at /agent_portal — it is now reached through
// "Become an Agent" (the public explanation of the role) and through Sign In →
// Agent. The internal label still exists in translations for non-navigation
// use, but no public surface renders it as a destination.
//
// GROUP A ARTBOARD PORT — the markup is the approved Main artboard's header:
// `<header class="nav"><div class="wrap navin">` with the brand lockup, one
// `<nav class="links">` strip and the `.acts` action group carrying `.ib`
// (appearance), `.btn btn-g` (account) and `.btn btn-p` (Register).
//
// "Browse found items" (`/lost`, the OwnerView search journey) is the
// artboard's second destination and is restored here: the artboard's header has
// five links and the earlier four-link bar was the reason its strip wrapped to
// two rows (see the measurements in styles/r4m-ui/components.css).
//
// Three deliberate differences from the artboard, all app-owned:
//   · Sign in / My Account / Register / Sign out are the bar's real
//     session-aware controls (the artboard's static "Sign in"/"Register" pair
//     only ever describes a signed-out visitor), and the admin console entry
//     appears inside `.links` for an administrator, exactly as before;
//   · the artboard's second `.ib` (language) has no counterpart here — the app
//     ships English copy only (commit e073c8e) — so the tray holds the one
//     control the app actually owns;
//   · the compact drawer is gone in favour of the artboard's own responsive
//     behaviour: below 760px `.links` becomes a horizontally scrolling strip
//     (styles/r4m-ui/base.css), so every destination stays reachable without a
//     disclosure, and every control keeps its 44px target.
export default function Navbar({ appearance, setAppearance, currentView, setView, token, logout, isAccountView = false, accountSignedIn = false, onOpenAccount, onNavigate, onRegisterAgent, onReportLost, onBrowseFound, isReportLostView = false, showAppearanceControl = true }: NavbarProps) {
  const t = translations.en;
  const appearanceLabels = {
    appearance: t.appearanceLabel,
    light: t.appearanceLight,
    dark: t.appearanceDark,
    system: t.appearanceSystem,
  };
  const [isAdmin, setIsAdmin] = useState(false);
  // PHASE 11B — ONE SOURCE OF TRUTH FOR "IS SOMEONE SIGNED IN".
  //
  // Before this, the bar's entire idea of a session was `token` — the
  // agent/admin localStorage token. A customer session is a server-side cookie,
  // so a customer who had just completed OTP sign-in on /account still saw the
  // PUBLIC bar (a "Sign in" button), and an admin reverted to that same public
  // state the moment they navigated away from /console (because App only passed
  // adminToken while currentView === 'admin'). `signedIn` is the one derived
  // flag every surface below reads, so all three roles agree. This adds no
  // second authentication mechanism: it consumes the SAME session state App
  // already owns.
  const signedIn = Boolean(token) || accountSignedIn;

  // PHASE 16 — A LIVE TOKEN SESSION IS STILL A SESSION.
  //
  // A token session is NOT a customer session, so it must not be offered "Sign
  // in" (a signed-in operator told they are signed out) and must not be
  // re-pointed at /account (a different untruth). For a token-only session the
  // account control is simply not rendered: the bar keeps the public
  // destinations and the ONE truthful action, Sign out, and the agent/admin
  // surfaces carry their own navigation.
  const isTokenOnlySession = Boolean(token) && !accountSignedIn && !isAccountView;

  // The account control's label. `isAccountView` deliberately stays the FIRST
  // test and keeps this exact contiguous shape: publicNavigation.test.ts pins
  // `isAccountView ? (lang === 'en' ? 'My Account'` as the tripwire proving a
  // signed-OUT visitor is never offered "My Account" as a destination.
  const accountControlLabel = isAccountView ? ('My Account') : accountSignedIn ? ('My Account') : t.signInBtn;

  // Check if admin is logged in (to conditionally show admin console link)
  useEffect(() => {
    const adminToken = localStorage.getItem('admin_token');
    setIsAdmin(!!adminToken);
  }, [currentView, token]);

  const handleNavClick = (view: 'home' | 'finder' | 'owner' | 'agent' | 'admin' | 'terms' | 'privacy' | 'help' | 'signin' | 'becomeAgent') => {
    if (onNavigate) onNavigate(view);
    else setView(view);
    // After a destination is selected, move focus to the persistent main
    // landmark so keyboard and assistive-technology users enter the new view.
    document.getElementById('main-content')?.focus();
  };

  const handleReportLostClick = () => {
    if (onReportLost) {
      onReportLost();
      document.getElementById('main-content')?.focus();
    } else {
      handleNavClick('owner');
    }
  };

  const handleAccountClick = () => {
    if (onOpenAccount) onOpenAccount();
    document.getElementById('main-content')?.focus();
  };

  const handleRegisterClick = () => {
    if (onRegisterAgent) onRegisterAgent();
    else handleNavClick('becomeAgent');
  };

  /** The public destinations, in the artboard's order. `active` drives the
   *  carried `aria-current="page"` marker — never colour alone: the artboard's
   *  `.links [aria-current="page"]` rule adds weight and an underline. */
  const destinations: Array<{ id: string; label: string; active: boolean; onClick: () => void }> = [
    { id: 'home', label: 'Home', active: currentView === 'home', onClick: () => handleNavClick('home') },
    {
      id: 'browse-found',
      label: 'Browse found items',
      // The artboard's second destination. It is active on the owner/browse
      // journey, but NOT while that same journey is showing the lost-report
      // entry point — there "I Lost Something" is the truthful marker.
      active: currentView === 'owner' && !isReportLostView,
      onClick: () => {
        if (onBrowseFound) onBrowseFound();
        else handleNavClick('owner');
        document.getElementById('main-content')?.focus();
      },
    },
    { id: 'report-lost', label: 'I Lost Something', active: isReportLostView, onClick: handleReportLostClick },
    { id: 'found', label: t.finderBtn, active: currentView === 'finder', onClick: () => handleNavClick('finder') },
    { id: 'become-agent', label: t.becomeAgentBtn, active: currentView === 'becomeAgent', onClick: () => handleNavClick('becomeAgent') },
  ];
  return (
    <header className="nav">
      <div className="wrap navin">
        {/* Brand lockup. Return4me navigates by switching the App-owned
            `currentView` state, not by URL, so the project's own native
            navigation mechanism is a <button>: it carries a real accessible
            name, native activation and native focus. */}
        <button type="button" className="logo" onClick={() => handleNavClick('home')} aria-label="Go to Home">
          <img src="/assets/logo_wordmark_transparent.png" alt="Return4me Logo" width="210" height="42" referrerPolicy="no-referrer" />
        </button>
        <nav className="links" aria-label="Main navigation">
          {destinations.map((destination) => (
            <button
              key={destination.id}
              type="button"
              onClick={destination.onClick}
              aria-current={destination.active ? 'page' : undefined}
            >
              {destination.label}
            </button>
          ))}
          {isAdmin && (
            <button type="button" onClick={() => handleNavClick('admin')} aria-current={currentView === 'admin' ? 'page' : undefined}>
              {t.adminBtn}
            </button>
          )}
        </nav>
        <div className="acts">
          {showAppearanceControl && <AppearanceControl value={appearance} onChange={setAppearance} labels={appearanceLabels} />}
          {/* GROUP B — THE ARTBOARDS' ACTION TRAY: outline "Register", then the
              dark primary "Sign in". The handlers are untouched (Register still
              opens the agent registration it always opened, Sign in still opens
              the account chooser); only the order and the two button styles are
              the drawing's, which is what every public artboard shows. */}
          {currentView === 'becomeAgent' && !signedIn ? (
            <>
              <button
                type="button"
                className="btn btn-g"
                onClick={() => handleNavClick('signin')}
                aria-current={currentView === 'signin' ? 'page' : undefined}
              >
                Sign in
              </button>
              <button type="button" className="btn btn-p" onClick={handleRegisterClick} aria-label="Register as a Return4me agent">Register</button>
            </>
          ) : (
            <>
              <button type="button" className="btn btn-g" onClick={handleRegisterClick} aria-label="Register as a Return4me agent">Register</button>
              {!isTokenOnlySession && (isAccountView || accountSignedIn ? (
                <button
                  type="button"
                  className="btn btn-g"
                  onClick={handleAccountClick}
                  aria-current={isAccountView || currentView === 'signin' ? 'page' : undefined}
                >
                  {accountControlLabel}
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-p"
                  onClick={() => handleNavClick('signin')}
                  aria-current={currentView === 'signin' ? 'page' : undefined}
                >
                  {accountControlLabel}
                </button>
              ))}
            </>
          )}
          {signedIn && (
            <button type="button" className="btn btn-g" onClick={logout}>
              <LogOut size={ICON_SIZE.ui} aria-hidden="true" />
              {t.logout}
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
