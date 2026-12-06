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
  it('uses the artboard scrim class instead of a flat black panel', () => {
    // GROUP A — this now asserts artboard markup: the scrim is the drawing's
    // `.scrim`, declared in the scoped artboard layer.
    expect(homeView).toContain('className="scrim"');
    const homeCss = read('src/styles/r4m-ui/pages/home.css');
    expect(homeCss).toContain('.r4m-ui[data-r4m-page="home"] .scrim{position:absolute;inset:0;background:linear-gradient');
  });

  it('the scrim is directional and never an opaque overlay', () => {
    // The artboard's scrim is a 90deg gradient: full strength at the copy edge,
    // fading right, plus a flat mobile stop. Every stop stays translucent.
    const homeCss = read('src/styles/r4m-ui/pages/home.css');
    const scrimBlock = homeCss.slice(homeCss.indexOf('.r4m-ui[data-r4m-page="home"] .scrim{'));
    expect(scrimBlock).toContain('linear-gradient(90deg,rgba(7,33,21,.92) 0%,rgba(7,33,21,.72) 42%,rgba(7,33,21,.08) 75%)');
    expect(scrimBlock).toContain('@media (max-width:760px)');
    const alphas = [...scrimBlock.matchAll(/rgba\([^)]*,\s*([0-9.]+)\s*\)/g)].map((m) => Number(m[1]));
    expect(alphas.length).toBeGreaterThan(3);
    expect(Math.max(...alphas)).toBeLessThan(1);
  });

  it('the photograph itself is still rendered with its real alt text and responsive sources', () => {
    // GROUP A — this now asserts artboard markup: one photograph with the
    // artboard's `srcSet`/`sizes` ladder and its alt text.
    expect(homeView).toContain('/assets/return4me-hero-found-id-nairobi-430w.webp 430w');
    expect(homeView).toContain('sizes="(max-width: 760px) 100vw, 1216px"');
    expect(homeView).toContain('alt="A passer-by picking up a Kenyan national ID card from a Nairobi pavement"');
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
  it('is rendered as the artboard `.btn`, not as a nav-link class', () => {
    // GROUP A — this now asserts artboard markup: the account control is the
    // artboard's `.btn btn-g` (its own 46px box and radius), which is a distinct
    // control from the `.links` strip beside it. The hand-rolled nav-link class
    // is still asserted gone.
    expect(navbarCode).not.toContain('signInButtonClass');
    expect(navbarCode).toContain('className="btn btn-g"');
    expect(navbarCode).toContain('className="btn btn-p"');
    // The 46px box lives in the artboard rule, not in a local literal.
    expect(read('src/styles/r4m-ui/base.css')).toContain('min-height:46px');
  });

  it('keeps readable text in every state (no white-on-light, no gradients)', () => {
    // The artboard's `.btn-g` is a white surface with forest foreground, so the
    // "white-on-light" defect class cannot return here.
    const base = read('src/styles/r4m-ui/base.css');
    expect(base).toContain('.r4m-ui .btn-g{background:#fff;color:#0B3B26;border-color:#D9D1BE}');
    expect(navbarCode).not.toMatch(/text-(white|primary-green)|gradient|from-|to-/);
    expect(read('src/components/ui/Button.tsx')).toContain('bg-primary-green hover:bg-primary-hover text-white');
  });

  it('stays reachable and announced', () => {
    expect(navbar).toContain("aria-current={currentView === 'signin' ? 'page' : undefined}");
    // GROUP A — one surface, one binding; the control exists at every width.
    const bindings = navbar.match(/handleNavClick\('signin'\)/g) || [];
    expect(bindings.length).toBeGreaterThanOrEqual(1);
    expect(navbar).not.toContain('hidden xl:flex');
  });
});
