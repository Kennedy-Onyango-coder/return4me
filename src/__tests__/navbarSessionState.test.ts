import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

// =============================================================================
// PHASE 11B — THE SITE CHROME MUST REFLECT THE SESSION THAT ACTUALLY EXISTS.
// =============================================================================
// The reported defect: "after signing in on each dashboard, the navbar still
// appears like the public navbar."
//
// ROOT CAUSE: the bar's only notion of a session was `token` — the agent/admin
// LOCALSTORAGE token. A customer session is a server-side COOKIE
// (services/customerAuth.ts), so App never passed anything to the bar for a
// customer, and `token={currentView === 'admin' ? adminToken : agentToken}`
// additionally meant an ADMIN's session vanished from the bar the moment
// /console was left. The bar therefore fell back to the public "Guest" +
// "Sign In" state for two of the three roles.
//
// These are source-level tripwires in the same style as
// publicNavigation.test.ts (this repository has no DOM/React harness), and they
// pin the fix in BOTH directions: the authenticated state, and the public IA
// that must not be disturbed by it.
// =============================================================================

const repoRoot = path.resolve(__dirname, '../..');
const read = (rel: string) => fs.readFileSync(path.resolve(repoRoot, rel), 'utf8');
const stripComments = (source: string) =>
  source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

const appTsx = read('src/App.tsx');
const navbarTsx = read('src/components/Navbar.tsx');
const navbarCode = stripComments(navbarTsx);
const accountTsx = read('src/components/CustomerAccountView.tsx');

describe('11B: the navbar reflects the live session for every role', () => {
  it('App resolves the CUSTOMER session (a cookie) and reports it to the bar', () => {
    // The SAME endpoint the account and /report-lost surfaces already use.
    expect(appTsx).toContain("fetch('/api/customer/me'");
    expect(appTsx).toContain('setCustomerSession');
    expect(appTsx).toContain('accountSignedIn={Boolean(customerSession)}');
  });

  it('a token-backed session is no longer dropped when the console is left', () => {
    expect(appTsx).toContain('token={agentToken || adminToken}');
    // The exact defect: adminToken was only passed while currentView === 'admin',
    // so navigating away reverted the bar to the public state.
    expect(appTsx).not.toContain("token={currentView === 'admin' ? adminToken : agentToken}");
  });

  it('the bar has ONE derived signed-in flag, and no longer keys off `token` alone', () => {
    // GROUP A — this now asserts artboard markup. The bar renders one action
    // tray instead of three surfaces, so the derived flag is asserted where it is
    // used: the account control, the Sign out action and the token-only branch.
    expect(navbarCode).toContain('const signedIn = Boolean(token) || accountSignedIn;');
    expect(navbarCode).toContain('{signedIn && (');
    // ...and the old token-only branch is gone.
    expect(navbarCode).not.toContain('{token ? (');
  });

  it('treats a signed-in account as an account, not a Sign In, everywhere it renders', () => {
    // GROUP A — there is one account control now, and it branches on BOTH
    // signals (the account surface flag and the cookie session), so it cannot
    // show a stale "Sign In" to a signed-in user.
    expect((navbarCode.match(/isAccountView \|\| accountSignedIn/g) || []).length).toBeGreaterThanOrEqual(1);
    expect(navbarCode).toContain('{!isTokenOnlySession && (isAccountView || accountSignedIn ? (');
  });

  it('the account control label keeps the public tripwire intact', () => {
    // publicNavigation.test.ts pins this exact contiguous shape as the proof that
    // a signed-OUT visitor is never offered "My Account".
    expect(navbarTsx).toMatch(/isAccountView \? \(lang === 'en' \? 'My Account'/);
    expect(navbarCode).toContain('const accountControlLabel =');
  });
});

describe('11B: ending a session actually ends it everywhere', () => {
  it('App logout revokes the customer cookie session, not just the tokens', () => {
    expect(appTsx).toContain("fetch('/api/customer/logout'");
    expect(appTsx).toContain('setCustomerSession(null)');
  });

  it('the account surface reports sign-out AND session expiry to App', () => {
    expect(accountTsx).toContain('onSessionEnded?');
    // ...and App clears the chrome state on that signal.
    expect(appTsx).toContain('onSessionEnded={() => setCustomerSession(null)}');
  });

  it('authentication re-resolves the session so the bar updates without a reload', () => {
    expect(appTsx).toContain('refreshCustomerSession();');
  });
});

describe('11B: the public navigation IA is unchanged', () => {
  it('keeps the artboard five destinations and the session-aware account control', () => {
    // GROUP A — this now asserts artboard markup: the drawing's header carries
    // five destinations, so Browse is no longer "promoted to the Home hero
    // only"; the hero still owns its search, which lands on the same section.
    for (const binding of ["handleNavClick('home')", "label: 'Browse found items'", "label: 'I Lost Something'", 't.finderBtn', 't.becomeAgentBtn', 't.signInBtn']) {
      expect(navbarTsx).toContain(binding);
    }
    expect(read('src/components/HomeView.tsx')).toContain('scrollToFoundItems');
    expect(navbarTsx).not.toMatch(/t\.agentBtn/);
    // Phase 11A: reporting is reached from within /lost, never as a sixth item.
    expect(navbarTsx).not.toContain("label: 'Report Lost'");
  });

  it('still routes Sign In through the one chooser', () => {
    // GROUP A — one surface, one binding: no width can drift to a second
    // destination for the same control.
    expect((navbarTsx.match(/handleNavClick\('signin'\)/g) || []).length).toBeGreaterThanOrEqual(1);
    expect(navbarTsx.match(/<nav className="links"/g) || []).toHaveLength(1);
  });

  it('the touch-target floor is preserved', () => {
    // GROUP A — the 44px floor now lives where the app declares it for the
    // artboard's link strip (the sub-760px rule, where the strip IS the
    // navigation) and in the artboard's own 46px `.btn` / 44px `.ib`.
    const components = read('src/styles/r4m-ui/components.css');
    const base = read('src/styles/r4m-ui/base.css');
    expect(components).toContain('min-height:44px');
    expect(base).toContain('min-height:46px');
    expect(base).toContain('.r4m-ui .ib{width:44px;height:44px');
  });

  it('the bar introduces no second authentication mechanism of its own', () => {
    // No network call, no credential storage, no agent-token handling in the bar.
    expect(navbarCode).not.toMatch(/fetch\(/);
    expect(navbarCode).not.toContain('agent_token');
    expect(navbarCode).not.toContain('customer_token');
  });
});
