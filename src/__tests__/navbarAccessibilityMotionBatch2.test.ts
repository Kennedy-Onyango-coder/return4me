// RETURN4ME NAVBAR BATCH 2 - accessibility + motion polish.
//
// The batch's four corrections were: (A) the logo is a native button, (B) the
// active public destination carries aria-current="page", (C) the header's
// motion honours a reduced-motion preference, and (D) the scrim keeps its
// literal because no semantic token exists.
//
// GROUP A — every assertion below now asserts artboard markup. The approved
// Main artboard's header is one `<nav class="links">` strip (no drawer, no
// bottom tab bar, no `motion/react`), so each test names the surface that
// implements its contract today. Where the mechanism changed — CSS instead of a
// motion library — the assertion names the new mechanism; the contract itself
// is unchanged.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';

const read = (p: string) => readFileSync(join(process.cwd(), 'src', p), 'utf8');

const NAVBAR = read('components/Navbar.tsx');
// Strip comments so an assertion cannot be satisfied by prose.
const code = NAVBAR.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/[^\n]*/g, ' ');
const baseCss = read('styles/r4m-ui/base.css');
const homeCss = read('styles/r4m-ui/pages/home.css');
const componentsCss = read('styles/r4m-ui/components.css');

describe('NAVBAR BATCH 2 - accessibility + motion polish', () => {
  // ------------------------------------------------------------ A. logo control
  it('renders the logo as a native button, not a div role="button"', () => {
    expect(code).not.toMatch(/<div[^>]*role="button"/);
    expect(code).toContain('<button type="button" className="logo"');
  });

  it('keeps the logo on the Home destination with its accessible name', () => {
    const start = code.indexOf('<button type="button" className="logo"');
    expect(start).toBeGreaterThan(-1);
    const logo = code.slice(start, code.indexOf('</button>', start));
    expect(logo).toContain("handleNavClick('home')");
    expect(logo).toContain('aria-label="Go to Home"');
  });

  it('drops the manual tabIndex and keydown emulation it no longer needs', () => {
    const start = code.indexOf('<button type="button" className="logo"');
    const logo = code.slice(start, code.indexOf('</button>', start));
    // Native buttons are focusable and activate on Enter/Space already.
    expect(logo).not.toContain('tabIndex');
    expect(logo).not.toContain('onKeyDown');
    expect(code).not.toMatch(/role="button"/);
  });

  // --------------------------------------------------------------- B. aria-current
  it('marks every main public destination with a current-view-aware aria-current', () => {
    // One destinations list, five entries, each carrying its own `active`
    // expression, and the single strip renders it as `aria-current`.
    expect(code).toContain("active: currentView === 'home'");
    expect(code).toContain("active: currentView === 'owner' && !isReportLostView");
    expect(code).toContain('active: isReportLostView');
    expect(code).toContain("active: currentView === 'finder'");
    expect(code).toContain("active: currentView === 'becomeAgent'");
    expect(code).toContain("aria-current={destination.active ? 'page' : undefined}");
    // The admin entry keeps its own conditional marker.
    expect(code).toContain("aria-current={currentView === 'admin' ? 'page' : undefined}");
  });

  it('never hardcodes aria-current to always-on for a destination', () => {
    // Inactive destinations must not claim to be the current page, so every
    // aria-current has to be conditional.
    const unconditional = code.match(/aria-current="page"/g) || [];
    expect(unconditional).toHaveLength(0);
  });

  it('carries the artboard public IA and gates admin', () => {
    const nav = code.slice(code.indexOf('<nav className="links"'), code.indexOf('</nav>'));
    expect(nav).toContain('{destinations.map((destination) => (');
    expect(code).toContain("label: 'Browse found items'");
    expect(code).toContain("label: 'I Lost Something'");
    // Agent Portal remains absent from public navigation.
    expect(nav).not.toContain('Agent Portal');
    // The admin destination stays conditional on the admin session.
    expect(nav).toMatch(/\{isAdmin && \([\s\S]*?handleNavClick\('admin'\)/);
  });

  it('announces the active destination from the ONE strip at every width', () => {
    // GROUP A — the drawer and the tab bar are gone, so there is exactly one
    // place the active state can be wrong, and it is driven by the same
    // `active` flag for every destination.
    expect(code.match(/<nav className="links"/g) || []).toHaveLength(1);
    expect(code.match(/aria-current=\{destination\.active/g) || []).toHaveLength(1);
    expect(code).not.toContain('AnimatePresence');
    expect(code).not.toContain('fixed bottom-0');
  });

  // --------------------------------------------------------- C. reduced motion
  it('derives reduced motion from the artboard CSS instead of an animation library', () => {
    // GROUP A — the header ships no JavaScript animation at all: the artboard's
    // motion is CSS, and the one reduced-motion policy for the whole ported
    // surface lives in the artboard layer.
    expect(code).not.toContain('motion/react');
    expect(code).not.toContain('useReducedMotion');
    expect(baseCss).toContain('@media (prefers-reduced-motion:reduce){.r4m-ui, .r4m-ui *, .r4m-ui *::before, .r4m-ui *::after{animation:none!important;transition:none!important}}');
  });

  it('removes the artboard entrance and float motion under reduced motion', () => {
    // The `.rv` entrance and the `.bob` floats collapse to nothing when motion is
    // reduced, because the policy above switches every animation off.
    expect(baseCss).toContain('.r4m-ui .rv{animation:r4m-rise');
    expect(homeCss).toContain('.r4m-ui[data-r4m-page="home"] .bob{animation:r4m-home-bob 5s ease-in-out infinite}');
    expect(homeCss).toContain('.r4m-ui[data-r4m-page="home"] .bob2{animation:r4m-home-bob 6s ease-in-out 1.2s infinite}');
  });

  it('removes the active-link underline transition under reduced motion but keeps it otherwise', () => {
    // The artboard's active destination underline is a CSS pseudo-element; its
    // colour transition is declared on the link and the reduced-motion policy
    // above is what switches it off.
    expect(componentsCss).toContain('.r4m-ui .links button[aria-current="page"]::after{content:"";position:absolute;left:14px;right:14px;bottom:4px;height:2px;border-radius:2px;background:#EA7A1C}');
    expect(componentsCss).toContain('transition:color .2s,background .2s');
  });

  it('keeps the header fully functional without a disclosure', () => {
    // GROUP A — the drawer is not "animated differently"; it does not exist.
    // Every destination is rendered unconditionally, in one strip, at every
    // width, which is strictly less state to get wrong.
    expect(code).not.toContain('setIsOpen');
    expect(code).not.toContain('isOpen');
    expect(code).toContain('{destinations.map((destination) => (');
    // Below 760px the strip becomes a scrolling row instead of hiding.
    expect(baseCss).toContain('.r4m-ui .links{order:3;flex-basis:100%;justify-content:flex-start;flex-wrap:nowrap;overflow-x:auto}');
  });

  it('does not disable the artboard motion for everyone', () => {
    // The default (non-reduced) animations must remain present.
    expect(baseCss).toContain('@keyframes r4m-rise{from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:none}}');
    expect(homeCss).toContain('@keyframes r4m-home-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-10px)}}');
  });

  // ------------------------------------------------------------------ D. scrim
  it('keeps the artboard scrim literal because no suitable token exists', () => {
    // GROUP A — the header has no scrim; the one scrim on this surface is the
    // hero's, drawn with the artboard's own literal gradient. The repository
    // still has no semantic scrim token, so the literal is kept rather than
    // inventing a token purely to remove it.
    expect(homeCss).toContain('background:linear-gradient(90deg,rgba(7,33,21,.92) 0%,rgba(7,33,21,.72) 42%,rgba(7,33,21,.08) 75%)');
    expect(code).not.toContain('bg-black/40');
  });
});

