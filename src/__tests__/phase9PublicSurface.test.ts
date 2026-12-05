import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

// =============================================================================
// PHASE 9 — PUBLIC SURFACE (Requests 01, 03, 06, 13)
// =============================================================================
// Source-level tripwires for the homepage/hero/marketing work.
// Same technique (and the same rationale) as publicNavigation.test.ts: this
// repository has no DOM harness, so the contract is asserted against the real
// source that ships.

const repoRoot = path.resolve(import.meta.dirname, '..', '..');
const read = (rel: string) => fs.readFileSync(path.resolve(repoRoot, rel), 'utf8');
const homeView = read('src/components/HomeView.tsx');
const navbar = read('src/components/Navbar.tsx');
// UX-02: the component deliberately documents the control it replaced, so every
// "must not be present any more" assertion runs against the comment-stripped
// source (the repository's established technique) and can never be satisfied by
// prose.
const navbarCode = navbar.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/^\s*\/\/.*$/gm, ' ');
const indexCss = read('src/index.css');

describe('Request 01 — hero text legibility over the real photograph', () => {
  it('uses the documented directional scrim class instead of a flat black panel', () => {
    expect(homeView).toContain('r4m-hero-scrim');
    expect(indexCss).toContain('.r4m-hero-scrim');
  });

  it('the scrim is directional on larger screens and never an opaque overlay', () => {
    // Direction: full strength at the edge where the copy column sits, fading to
    // transparent across the frame, plus a separate vertical stop.
    expect(indexCss).toMatch(/\.r4m-hero-scrim \{[\s\S]*?linear-gradient\(\s*to bottom/);
    expect(indexCss).toMatch(/@media \(min-width: 640px\) \{[\s\S]*?\.r4m-hero-scrim \{[\s\S]*?linear-gradient\(\s*to right/);
    // Every stop is translucent — no 1.0 alpha anywhere in the scrim.
    const scrimBlock = indexCss.slice(indexCss.indexOf('.r4m-hero-scrim'));
    const alphas = [...scrimBlock.matchAll(/rgba\([^)]*,\s*([0-9.]+)\s*\)/g)].map((m) => Number(m[1]));
    expect(alphas.length).toBeGreaterThan(4);
    // Mobile text legibility intentionally uses a near-opaque, but never
    // fully opaque, scrim stop; desktop remains a directional blend.
    expect(Math.max(...alphas)).toBeLessThan(1);
  });

  it('the photograph itself is still rendered with its real alt text and responsive sources', () => {
    expect(homeView).toContain('type="image/webp"');
    expect(homeView).toMatch(/srcSet=\{active \? `\/assets\/\$\{s\.img\}-430w\.webp 430w/);
    expect(homeView).toContain("alt={active ? s.alt : ''}");
    // The old token-percentage gradients that caused the complaint are gone.
    expect(homeView).not.toContain('bg-gradient-to-r from-primary-green/20');
    expect(homeView).not.toContain('bg-gradient-to-t from-primary-green/15');
  });
});

describe('Request 03 — homepage marketing describes real capability only', () => {
  const sections = read('src/components/HomeMockupSections.tsx');

  it('the homepage presents the three real handover roles', () => {
    for (const role of ['The finder', 'The approved agent', 'The owner']) {
      expect(sections).toContain(role);
    }
  });

  it('claims no guaranteed recovery or unsupported earnings figure', () => {
    expect(sections).not.toMatch(/guarantee(?:d)?|average earnings|per month|monthly income/i);
    expect(sections).not.toMatch(/KES\\s?\\d|Ksh|shillings/i);
    expect(sections).toContain('M-Pesa reward on handover');
  });

  it('routes the public journeys through existing screens', () => {
    expect(sections).toContain("setView('owner')");
    expect(sections).toContain("setView('finder')");
    expect(sections).toContain("setView('becomeAgent')");
  });
});

// Request 06 originally added the homepage category explorer. The entire
// category-discovery section was later REMOVED from the homepage as a product
// decision (it served no purpose there), so the presentation that block pinned
// is gone by design and must not come back by accident. Category SELECTION is
// untouched everywhere it is actually required: the lost/found reporting flows
// and the public search surface keep consuming the same live category list.
describe('Request 06 — homepage category explorer (removed)', () => {
  it('the homepage renders no category-discovery section', () => {
    expect(homeView).not.toContain('<CategoryExplorer');
    expect(homeView).not.toContain('discover-heading');
    // The flat, hand-typed wall of categories the explorer replaced stays gone.
    expect(homeView).not.toContain('const CATEGORY_GROUPS');
  });
});

describe('Request 13 — Sign In is a distinct control, not a nav link', () => {
  it('is rendered with the shared Button primitive, not with a nav-link class', () => {
    // UX-02: the hand-rolled `signInButtonClass` (its own 44px height, 13px type
    // step, border and focus stack) is gone for good — Sign In is now the shared
    // Button at `size="md"` (44px / text-body / rounded-standard). "A distinct
    // control, not a nav link" is expressed by the ONE button vocabulary now
    // instead of by a second local class, which is what UX-02 §15 requires.
    expect(navbarCode).toContain("import Button from './ui/Button'");
    expect(navbarCode).not.toContain('signInButtonClass');
    const desktopButtons = [...navbarCode.matchAll(/<Button\b[\s\S]*?<\/Button>/g)];
    const signInButton = desktopButtons[1]?.[0] ?? '';
    expect(signInButton).toContain('size="md"');
    expect(signInButton).toContain('variant="outline"');
    expect(desktopButtons[0]?.[0] ?? '').toContain('variant="primary"');
    // The 44px floor lives in the primitive, not in a local literal.
    expect(read('src/components/ui/Button.tsx')).toContain("md: 'h-11 px-5 text-body");
  });

  it('keeps readable text in every state (no white-on-light, no gradients)', () => {
    // The control no longer sets a text colour by hand at all: the foreground is
    // the variant's (brand-green surface + its own foreground, ~12:1 in the light
    // theme), so the "white-on-light" defect class cannot return here.
    const desktopButtons = [...navbarCode.matchAll(/<Button\b[\s\S]*?<\/Button>/g)];
    const signInButton = desktopButtons[1]?.[0] ?? '';
    expect(signInButton).toContain('variant="primary"');
    expect(signInButton).not.toMatch(/text-(white|primary-green)|gradient|from-|to-/);
    expect(read('src/components/ui/Button.tsx')).toContain('bg-primary-green hover:bg-primary-hover text-white');
  });

  it('stays reachable and announced', () => {
    expect(navbar).toContain("aria-current={currentView === 'signin' ? 'page' : undefined}");
    const bindings = navbar.match(/handleNavClick\('signin'\)/g) || [];
    expect(bindings.length).toBeGreaterThanOrEqual(3);
  });
});
