// =============================================================================
// RETURN4ME UX-02 — PUBLIC NAVIGATION & GLOBAL CHROME
// =============================================================================
//
// GROUP A — every assertion below now asserts artboard markup. The approved Main
// artboard's chrome is ONE `<header class="nav">` with a `.wrap navin` row, a
// `.links` destination strip and an `.acts` tray: no desktop row, no compact
// fallback, no drawer, no bottom tab bar. Each test keeps the contract it always
// guarded (locked IA, no agent/admin exposure, the account control reachable at
// every width, aria-current never stale, motion opt-out, touch floor, the
// authenticated boundary) and names the surface that implements it today.
//
// WHY SOURCE-LEVEL: this repository has no DOM/React harness (no jsdom, no React
// Testing Library), so the contracts are asserted against the real source, with
// comments stripped so an assertion can never be satisfied by prose.
// =============================================================================
import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

const repoRoot = path.resolve(__dirname, '../..');
const read = (rel: string) => fs.readFileSync(path.resolve(repoRoot, rel), 'utf8').replace(/\r\n/g, '\n');
const stripComments = (source: string) =>
  source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

const navbarTsx = read('src/components/Navbar.tsx');
const navbar = stripComments(navbarTsx);
const appearanceControl = stripComments(read('src/components/AppearanceControl.tsx'));
const appTsx = read('src/App.tsx');
const appCode = stripComments(appTsx);
const homeView = read('src/components/HomeView.tsx') + read('src/components/HomeMockupSections.tsx') + read('src/components/HomeMarketplace.tsx');
const indexCss = read('src/index.css');
const baseCss = read('src/styles/r4m-ui/base.css');
const homeCss = read('src/styles/r4m-ui/pages/home.css');
const componentsCss = read('src/styles/r4m-ui/components.css');

function bound(source: string, from: string, to: string, name: string): string {
  const start = source.indexOf(from);
  expect(start, `${name}: anchor "${from}" must exist`).toBeGreaterThan(-1);
  const end = source.indexOf(to, start);
  expect(end, `${name}: end anchor "${to}" must exist after "${from}"`).toBeGreaterThan(start);
  const slice = source.slice(start, end);
  expect(slice.length, `${name}: slice must not be empty`).toBeGreaterThan(0);
  return slice;
}

describe('UX-02 public navigation (locked information architecture)', () => {
  it('exposes the artboard five destinations and routes the account control through App state', () => {
    expect(strip).toContain('{destinations.map((destination) => (');
    expect(navbar).toContain("label: 'Home'");
    expect(navbar).toContain("label: 'Browse found items'");
    expect(navbar).toContain("label: 'I Lost Something'");
    expect(navbar).toContain('label: t.finderBtn');
    expect(navbar).toContain('label: t.becomeAgentBtn');
    expect(navbar).toContain('handleReportLostClick');
    // The hero keeps its own search, which lands on the found-items section.
    expect(homeView).toContain('scrollToFoundItems');
    expect(homeView).toContain("document.getElementById('found-items')");
    // The account control sits in the tray (after the strip), not inside it.
    expect(tray).toContain("handleNavClick('signin')");
    expect(tray).toContain('accountControlLabel');
    expect(header.indexOf('</nav>')).toBeLessThan(header.indexOf('className="acts"'));
  });

  it('never exposes the Agent Portal, Admin, Dashboard or Claims as a public destination', () => {
    expect(navbar).not.toMatch(/t\.agentBtn/);
    expect(navbar).not.toMatch(/handleNavClick\('agent'\)/);
    expect(navbar).not.toMatch(/Agent Portal/);
    expect(navbar).not.toMatch(/handleNavClick\('(dashboard|claims|console)'\)/);
    // The ONE admin binding that exists is session-gated.
    expect((navbar.match(/handleNavClick\('admin'\)/g) || [])).toHaveLength(1);
    expect(strip).toMatch(/\{isAdmin && \([\s\S]*handleNavClick\('admin'\)/);
    expect(strip).not.toMatch(/handleNavClick\('admin'\)[\s\S]*\{isAdmin && \(/);
    expect(navbar).toContain("localStorage.getItem('admin_token')");
  });

  it('keeps the account control available at every width', () => {
    // One tray, one binding, no gate: there is no width where the control is
    // unreachable, which is what the three-surface pin used to guarantee.
    const accountBindings = navbar.match(/handleNavClick\('signin'\)/g) || [];
    expect(accountBindings.length).toBeGreaterThanOrEqual(1);
    expect(tray).toContain('{accountControlLabel}');
    // The label source is asserted where it is declared, so the tray keeps the one
    // App-owned string even though the literal dictionary key lives above it.
    expect(navbar).toContain('t.signInBtn');
    expect(navbar).not.toContain('hidden xl:flex');
  });

  it('keeps the appearance control reachable in the one tray, on the App-owned props', () => {
    expect((navbar.match(/<LanguageControl /g) || [])).toHaveLength(0);
    expect((navbar.match(/<AppearanceControl /g) || [])).toHaveLength(1);
    expect(tray).toContain('<AppearanceControl value={appearance} onChange={setAppearance} labels={appearanceLabels} />');
    expect((navbar.match(/value=\{appearance\} onChange=\{setAppearance\}/g) || [])).toHaveLength(1);
    // No local state, no second source of truth for the preference.
    expect(navbar).not.toMatch(/useState[^;]*(?:lang|language|appearance|theme)/i);
    expect(appearanceControl).not.toMatch(/localStorage|matchMedia/);
    // One icon action, not a three-way segmented control.
    expect(appearanceControl).toContain('const Icon = isDark ? Sun : Moon');
    expect(appearanceControl).toContain('aria-pressed={isDark}');
    expect(appearanceControl).toContain('data-appearance-toggle');
    expect(appearanceControl).not.toContain('data-appearance-option');
    expect(appearanceControl).not.toContain('role="group"');
  });

  it('orders the header exactly like the artboard: brand, destinations, actions', () => {
    const logoIndex = header.indexOf('className="logo"');
    const stripIndex = header.indexOf('<nav className="links"');
    const trayIndex = header.indexOf('className="acts"');
    expect(logoIndex).toBeGreaterThan(-1);
    expect(stripIndex).toBeGreaterThan(logoIndex);
    expect(trayIndex).toBeGreaterThan(stripIndex);
  });
});


const header = bound(navbar, '<header', '</header>', 'header');
const strip = bound(navbar, '<nav className="links"', '</nav>', 'destination strip');
const tray = bound(navbar, '<div className="acts">', '</header>', 'action tray');

describe('UX-02 account control treatment (one button system, one label source)', () => {
  it('renders the account control as the artboard `.btn`, not a second button system', () => {
    // GROUP A — the artboard's `.btn btn-g` / `.btn btn-p` are the ONE button
    // vocabulary on this bar, defined once in the artboard layer.
    expect(header).toContain('className="btn btn-g"');
    expect(header).toContain('className="btn btn-p"');
    expect(baseCss).toContain('.r4m-ui .btn{display:inline-flex;align-items:center;justify-content:center;gap:10px;min-height:46px');
    // The hand-rolled declarations this batch deleted must not come back.
    expect(navbar).not.toContain('signInButtonClass');
    expect(navbar).not.toContain('accountLinkClass');
    expect(navbar).not.toContain('signIn:hover:border');
    // Its label still comes from the one App-owned source, so a signed-in
    // customer reads "My Account" and never "Sign In".
    expect(navbar).toMatch(/isAccountView \? \('My Account'\)/);
  });

  it('keeps the account control a real button that opens the account surface', () => {
    expect(header).toMatch(/isAccountView \|\| accountSignedIn \?/);
    expect(header).toContain('handleAccountClick');
    // Phase 16 survives: a token-only operator session is never offered Sign In.
    expect((navbar.match(/!isTokenOnlySession &&/g) || []).length).toBeGreaterThanOrEqual(1);
  });
});

describe('UX-02 active route (never colour alone, never stale)', () => {
  it('marks the current destination with a conditional aria-current in the one strip', () => {
    expect(strip).toContain("aria-current={destination.active ? 'page' : undefined}");
    for (const active of ["active: currentView === 'home'", "active: currentView === 'owner' && !isReportLostView", 'active: isReportLostView', "active: currentView === 'finder'", "active: currentView === 'becomeAgent'"]) {
      expect(navbar, active).toContain(active);
    }
    // The account control advertises "current" only when the visitor is there.
    expect(navbar).toMatch(/aria-current=\{isAccountView \|\| currentView === 'signin' \? 'page' : undefined\}/);
    // Inactive destinations never claim to be current.
    expect(navbar).not.toMatch(/aria-current="page"/);
  });

  it('carries the active state with a rule + colour, not colour alone', () => {
    // The artboard's active destination: brand ink and a 2px rule under the
    // label. The drawn rule is `mockup-source/BecomeAgent.dc.html:26`
    // `.links a.on{color:#0B3B26}` — no extra weight; a bolder `aria-current`
    // label measured 1px wider and pushed the centred `.links` row 1px left.
    // The state is still two signals, never colour alone.
    expect(componentsCss).toContain('.r4m-ui .links button[aria-current="page"]{color:#0B3B26}');
    expect(componentsCss).toContain('.r4m-ui .links button[aria-current="page"]::after{content:"";position:absolute;left:14px;right:14px;bottom:4px;height:2px;border-radius:2px;background:#EA7A1C}');
    expect(componentsCss).toContain('.r4m-ui .links button:hover{background:#EEE8DA;color:#0B3B26}');
  });

  it('uses the artboard palette, never an off-brand nav state', () => {
    expect(navbar).not.toMatch(/primary-green/);
    // `align-items:flex-start` is the drawing's own behaviour for `.links a`
    // (label at the padding edge of a stretched flex item); a centred <button>
    // label sat 18px low on the 390px stacked row. See docs/drawing-corrections.md.
    expect(componentsCss).toContain('.r4m-ui .links button{position:relative;display:inline-flex;align-items:flex-start;padding:10px 14px');
    expect(indexCss).toMatch(/--appearance-primary:/);
    expect(indexCss).toMatch(/--appearance-primary-foreground:/);
  });
});

describe('UX-02 responsive navigation (one strip, no gate)', () => {
  it('keeps one bar at every width, with no breakpoint-gated duplicate', () => {
    expect(navbar).toContain('<div className="wrap navin">');
    expect(navbar).not.toMatch(/hidden xl:flex/);
    expect(navbar).not.toMatch(/hidden 2xl:flex/);
    expect(navbar).not.toMatch(/2xl:hidden/);
    expect(navbar).not.toMatch(/text-\[12px\]|text-\[13px\]/);
    // Below 760px the strip becomes a scrolling row instead of hiding.
    expect(baseCss).toContain('.r4m-ui .links{order:3;flex-basis:100%;justify-content:flex-start;flex-wrap:nowrap;overflow-x:auto}');
  });

  it('exposes every destination inside the strip, with no disclosure to open', () => {
    expect(strip).toContain('{destinations.map((destination) => (');
    expect(navbar).not.toContain('setIsOpen');
    expect(navbar).not.toContain('public-nav-menu');
    expect(navbar).toContain('className="wrap navin"');
  });

  it('sizes the bar from the artboard, not from arbitrary values', () => {
    expect(navbarTsx).toContain('<div className="wrap navin">');
    expect(baseCss).toContain('.r4m-ui .wrap{width:100%;max-width:1280px;margin:0 auto;padding:0 32px}');
    expect(baseCss).toContain('.r4m-ui .navin{display:flex;align-items:center;gap:24px;min-height:76px;flex-wrap:wrap;padding-top:8px;padding-bottom:8px}');
    expect(baseCss).toContain('.r4m-ui .nav{position:sticky;top:0;z-index:20;background:rgba(247,244,236,.88);backdrop-filter:saturate(1.4) blur(14px);border-bottom:1px solid #E4DDCC}');
    // No arbitrary shadow survives on the chrome.
    expect(navbar).not.toMatch(/shadow-\[/);
  });
});


describe('UX-02 keyboard, focus, touch and motion', () => {
  it('needs no disclosure behaviour because there is no disclosure', () => {
    // GROUP A — the compact menu, its Escape handler, its focus restoration and
    // its open/closed state are all gone with the drawer. The strongest version
    // of "a disclosure must not become a focus trap" is that there is no
    // disclosure: every destination is a plain, always-present button.
    expect(navbar).not.toContain('aria-expanded');
    expect(navbar).not.toContain("event.key === 'Escape'");
    expect(navbar).not.toContain('lastMenuTriggerRef');
    expect(navbar).not.toContain('preventDefault');
    expect(strip).toContain('<button');
    expect(strip).toContain('type="button"');
  });

  it('carries no local focus treatment on the navigation surface', () => {
    for (const [name, source] of [['Navbar', navbar]] as const) {
      expect(source, `${name} must not suppress or duplicate the global focus ring`)
        .not.toMatch(/focus(-visible)?:(outline-none|ring)/);
      expect(source, `${name} must not use a ring-offset override`).not.toMatch(/ring-offset/);
      expect(source, `${name} must not use a focus-within ring`).not.toMatch(/focus-within:ring/);
    }
    // The one indicator is declared exactly once, for the ported surface.
    expect(componentsCss).toContain('.r4m-ui :is(a,button,[role="button"]):focus-visible{outline:2px solid #145236;outline-offset:2px}');
    expect(indexCss).toContain('outline: 2px solid var(--appearance-focus)');
    expect(indexCss).toContain('.bg-primary-green :focus-visible');
  });

  it('keeps every destination and action on the touch-target floor', () => {
    // The artboard's own boxes: 46px `.btn`, 44px `.ib`, and the 44px floor on
    // the sub-760px strip where the links ARE the navigation.
    expect(baseCss).toContain('min-height:46px');
    expect(baseCss).toContain('.r4m-ui .ib{width:44px;height:44px');
    expect(componentsCss).toContain('min-height:44px');
    expect(navbar).not.toContain('h-11 w-11');
  });

  it('keeps the artboard motion opt-out for every animation on the surface', () => {
    expect(baseCss).toContain('@media (prefers-reduced-motion:reduce){.r4m-ui, .r4m-ui *, .r4m-ui *::before, .r4m-ui *::after{animation:none!important;transition:none!important}}');
    expect(navbar).not.toContain('useReducedMotion()');
    // No decorative continuous animation was introduced.
    expect(navbar).not.toContain('animate-bounce');
    expect(navbar).not.toContain('animate-pulse');
  });
});

describe('UX-02 navigation-local legacy audit', () => {
  it('introduces no arbitrary type, shadow, palette or off-ladder radius', () => {
    expect(navbar).not.toMatch(/text-\[\d+px\]/);
    expect(navbar).not.toMatch(/shadow-\[/);
    expect(navbar).not.toMatch(/\b(bg|text|border)-(emerald|amber|sky|red|orange|stone)-\d/);
    expect(navbar).not.toMatch(/rounded-(md|lg|xl|2xl|3xl)\b/);
    expect(navbar).not.toMatch(/min-w-\[|w-\[290px\]|w-\[340px\]/);
    expect(navbar).not.toMatch(/space-x-\d|space-y-1\.5|py-2\.5|py-3\.5/);
    expect(navbar).not.toContain('focus:outline-none');
    expect(navbar).not.toContain('focus-within:');
  });

  it('reads every icon from the UX-01 ladder or the artboard glyph set', () => {
    // GROUP A — the bar draws only the log-out glyph on a live session, and it
    // reads that size from the shared ladder; nothing uses an ad-hoc number.
    expect(navbar).toContain("import { ICON_SIZE } from './ui/iconSize'");
    expect(navbar).not.toMatch(/size=\{\d+\}/);
    expect(navbar).toContain('size={ICON_SIZE.ui}');
    expect(read('src/components/ui/iconSize.ts')).toContain('export const ICON_LADDER');
  });

  it('uses the artboard type, radius and elevation values rather than raw Tailwind names', () => {
    expect(componentsCss).toContain("font:600 14.5px 'Plus Jakarta Sans',sans-serif");
    expect(componentsCss).toContain('border-radius:10px');
    expect(baseCss).toContain('border-radius:12px');
    expect(indexCss).toContain('--radius-standard: 12px');
    expect(indexCss).toContain('--shadow-raised: var(--elevation-raised)');
  });
});

describe('UX-02 authenticated / public boundary', () => {
  it('never mounts the public Navbar on an authenticated dashboard surface', () => {
    const publicReturnStart = appCode.lastIndexOf('return (');
    const dashboardBranch = appCode.slice(appCode.indexOf('if (dashboardSurface)'), publicReturnStart);
    const publicBranch = appCode.slice(publicReturnStart);
    expect(dashboardBranch).toContain('<DashboardShell');
    expect(dashboardBranch).not.toContain('<PublicNav');
    expect(publicBranch).toContain('<PublicNav');
    expect(read('src/components/r4m/PublicNav.tsx')).toContain('return <Navbar {...props} />');
    for (const surface of ["'account'", "'agent'", "'admin'"]) {
      expect(appCode).toContain(`dashboardSurface === ${surface}`);
    }
  });

  it('does not touch authentication, routing or session behaviour', () => {
    expect(navbar).not.toMatch(/customer_token|agent_token/);
    expect(navbar).not.toMatch(/fetch\(/);
    expect(navbar).toContain('const signedIn = Boolean(token) || accountSignedIn;');
    expect(navbar).toContain('const isTokenOnlySession = Boolean(token) && !accountSignedIn && !isAccountView;');
    expect(appTsx).toContain('token={agentToken || adminToken}');
    expect(appTsx).toContain("fetch('/api/customer/me'");
    const publicRoutes = read('src/utils/publicRoutes.ts');
    for (const routePath of ["const AGENT_PATH = '/agent_portal';", "const FOUND_PATH = '/found'"]) {
      expect(publicRoutes).toContain(routePath);
    }
  });
});

