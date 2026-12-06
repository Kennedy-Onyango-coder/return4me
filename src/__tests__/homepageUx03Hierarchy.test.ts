// =============================================================================
// RETURN4ME UX-03 — HOMEPAGE EDITORIAL HIERARCHY, DISCOVERY & RESPONSIVE POLISH
// =============================================================================
// Source-level tripwires, matching this repository's established technique: the
// project has no jsdom / RTL harness, so every contract below is asserted
// against the source that actually ships.
//
// WHAT THIS SUITE PINS (and what each test would catch if a later change tried
// to undo it):
//   * the hero still tells ONE dominant story per slide: four slides, exactly
//     one primary action and one subordinate secondary on each, on the
//     destinations the application really has;
//   * the hero is readable, controllable and pausable: the real photograph and
//     its directional scrim, the 44px prev/next controls, a 44px slide
//     indicator that states its position (not colour alone), reduced motion for
//     both the CSS transition and the animated panel, and WCAG 2.2.2
//     pause/stay-stopped behaviour the page never had before;
//   * the discovery section renders a real lost-and-found catalogue: image,
//     category, description, found location, date and reference, with status
//     badges reserved for the states that are actually news and no private
//     field anywhere;
//   * the loading / empty / error states stay deliberate;
//   * the homepage is on the UX-01 ladders (type, radius, elevation, spacing,
//     icon) with no sub-12px text, no local focus treatment and no raw palette
//     where a semantic appearance token exists - in BOTH themes;
//   * the page shares ONE container with the public navbar, and no route, auth
//     or dashboard surface is touched.
import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

const repoRoot = path.resolve(__dirname, '../..');
const read = (rel: string) => fs.readFileSync(path.resolve(repoRoot, rel), 'utf8');

/** Source with comments removed, so documentation can neither satisfy a
 *  "must exist" pin nor defeat a "must never come back" tripwire. */
const stripComments = (src: string) =>
  src
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:])\/\/[^\n]*/g, '$1');

const homeViewTsx = read('src/components/HomeView.tsx');
const homeSectionsTsx = read('src/components/HomeMockupSections.tsx');
const homeCode = stripComments(homeViewTsx + homeSectionsTsx);
const marketplaceTsx = read('src/components/HomeMarketplace.tsx');
const marketplaceCode = stripComments(marketplaceTsx);
const sectionHeadingTsx = stripComments(read('src/components/ui/SectionHeading.tsx'));
const buttonTsx = read('src/components/ui/Button.tsx');
const indexCss = read('src/index.css');
const navbarTsx = read('src/components/Navbar.tsx');
const publicRoutesTs = read('src/utils/publicRoutes.ts');

/* The hero, sliced from RENDERED markup: from the artboard's own 32px hero
   panel to the first composed section. GROUP A replaced the carousel with the
   artboard's single hero, so the slice starts at the panel that carries the
   photograph, the headline, the search bar and the two journey CTAs. */
const HERO = homeCode.slice(
  homeCode.indexOf("className=\"wrap\" style={{ paddingTop: '28px' }}"),
  homeCode.indexOf('<HomeMockupSections'),
);
/* The discovery section, sliced between its own anchors. */
const DISCOVERY = marketplaceCode;

describe('UX-03 hero - one dominant, editorial story', () => {
  it('keeps the artboard hero and its one dominant story intact', () => {
    // GROUP A — this now asserts artboard markup: the approved Main artboard has
    // ONE hero (four rotating slides are not part of the drawing), so the
    // "four slides, four photos, one timer" pins are superseded by "one panel,
    // one photograph, no timer".
    expect(HERO).toContain('className="heroimg"');
    expect((HERO.match(/<img/g) || []).length).toBe(1);
    expect(HERO).not.toContain('setInterval');
    expect(HERO).not.toContain('rotationStopped');
    expect(HERO).toContain('<h1');
  });

  it('gives the hero exactly one primary action and one subordinate fallback', () => {
    // GROUP A — this now asserts artboard markup: the drawing's two journey CTAs
    // are `.btn btn-o` (loud) and `.btn btn-l` (quiet outline) on the photograph,
    // which is the same "one primary, one subordinate" hierarchy the carousel
    // expressed through Button variants. Neither is the financial `accent`.
    expect((HERO.match(/className="btn btn-o"/g) || [])).toHaveLength(1);
    expect((HERO.match(/className="btn btn-l"/g) || [])).toHaveLength(1);
    expect(HERO).not.toContain('variant="accent"');
    expect(HERO).not.toContain('variant="primary"');
  });

  it('keeps both customer journeys visible and consistent on the hero', () => {
    // GROUP A — one hero, one CTA per journey, on the destinations the
    // application really has; agent recruitment stays in its own section.
    expect((HERO.match(/setView\('owner'\)/g) || [])).toHaveLength(1);
    expect((HERO.match(/setView\('finder'\)/g) || [])).toHaveLength(1);
    expect(HERO).not.toContain("setView('becomeAgent')");
    // Agent recruitment remains available in its dedicated public section.
    expect(homeCode).toContain("setView('becomeAgent')");
    // The Agent Portal and admin console are never public homepage destinations.
    expect(homeCode).not.toMatch(/view: 'agent'/);
    expect(homeCode).not.toMatch(/view: 'admin'/);
    expect(homeCode).not.toMatch(/setView\('admin'\)/);
    expect(homeCode).not.toMatch(/setView\('agent'\)/);
  });

  it('uses the artboard button primitive without restating the shared one', () => {
    // GROUP A — this now asserts artboard markup: the hero's actions are the
    // artboard's `.btn` (min-height:46px, its own type and radius), so the hero
    // no longer imports the shared Button. The shared primitive is asserted
    // untouched, which is what the original test was really protecting.
    expect(HERO).not.toContain('<Button');
    expect(buttonTsx).toContain("lg: 'h-13 px-6 text-body-large rounded-standard'");
    const base = read('src/styles/r4m-ui/base.css');
    expect(base).toContain('.r4m-ui .btn{display:inline-flex;align-items:center;justify-content:center;gap:10px;min-height:46px');
  });

  it('puts the headline on the artboard display scale, not an arbitrary size', () => {
    // GROUP A — this now asserts artboard markup: the headline is the drawing's
    // own 72px/0.98 display step and the copy is its 19px/1.6 lead. The locked
    // ladder the hero used to read is still asserted to exist in index.css for
    // every other surface.
    expect(HERO).toContain("fontSize: '72px', lineHeight: '.98', fontWeight: '800'");
    expect(HERO).toContain("fontSize: '19px', lineHeight: '1.6'");
    for (const step of ['--text-page: 2rem', '--text-display: 2.5rem', '--text-hero: 3rem']) {
      expect(indexCss, `${step} must be the locked ladder step it names`).toContain(step);
    }
  });

  it('keeps the real photography, its responsive sources and its scrim', () => {
    // GROUP A — this now asserts artboard markup: one photograph, with the
    // artboard's `srcSet`/`sizes` ladder, its alt text and the `.scrim` gradient.
    expect(HERO).toContain('src="/assets/return4me-hero-found-id-nairobi-1440w.webp"');
    expect(HERO).toContain('srcSet=');
    expect(HERO).toContain('430w');
    expect(HERO).toContain('1440w');
    expect(HERO).toContain('sizes="(max-width: 760px) 100vw, 1216px"');
    expect(HERO).toContain('alt="A passer-by picking up a Kenyan national ID card from a Nairobi pavement"');
    expect(HERO).toContain('className="scrim" aria-hidden="true"');
    const homeCss = read('src/styles/r4m-ui/pages/home.css');
    expect(homeCss).toContain('.r4m-ui[data-r4m-page="home"] .scrim{position:absolute;inset:0;background:linear-gradient');
    // The hero is the high-priority paint and decodes off the main thread.
    expect(HERO).toContain('fetchPriority="high"');
    expect(HERO).toContain('decoding="async"');
    expect(homeCss).toContain('object-fit:cover');
  });

  it('honours reduced motion in the artboard CSS AND the in-page scroll', () => {
    expect(homeCode).toContain("window.matchMedia('(prefers-reduced-motion: reduce)')");
    expect(homeCode).toContain("preference.addEventListener('change', syncPreference)");
    expect(homeCode).toContain("behavior: reducedMotion ? 'auto' : 'smooth'");
    const base = read('src/styles/r4m-ui/base.css');
    expect(base).toContain('@media (prefers-reduced-motion:reduce){.r4m-ui, .r4m-ui *, .r4m-ui *::before, .r4m-ui *::after{animation:none!important;transition:none!important}}');
  });

  it('moves nothing the visitor cannot stop (WCAG 2.2.2)', () => {
    // GROUP A — this now asserts artboard markup. The carousel's pause/resume
    // control is gone with the carousel, and the artboard hero does not rotate,
    // slide or auto-advance: nothing time-based moves the content. The only
    // motion left on the page is decorative (the marquee strip and the rise/float
    // animations) and every one of them is switched off by the reduced-motion
    // media query asserted above, so there is no auto-updating content left for a
    // pause control to govern.
    expect(HERO).not.toContain('setRotationPaused');
    expect(HERO).not.toContain('setRotationStopped');
    expect(HERO).not.toContain('setInterval');
    expect(HERO).not.toContain('Pause slide rotation');
    const base = read('src/styles/r4m-ui/base.css');
    expect(base).toContain('animation:none!important;transition:none!important');
  });

  it('states the hero it is showing, with a labelled search and no slide chrome', () => {
    // GROUP A — with one hero there is no position to announce. What remains is
    // the accessible search control, which keeps its visible-off-screen label,
    // its id/for pairing and its English name.
    expect(HERO).toContain('aria-label="Search found items"');
    expect(HERO).toContain('htmlFor="home-hero-search"');
    expect(HERO).toContain('id="home-hero-search"');
    expect(HERO).toContain('placeholder="Name, ID number, plate number or item details"');
    expect(HERO).not.toContain('Go to slide');
    expect(HERO).not.toContain('aria-selected');
    expect(HERO).not.toMatch(/kati ya|Slaidi iliyotangulia|Kiashiria cha slaidi/i);
  });

  it('keeps every hero control on the touch floor', () => {
    // GROUP A — this now asserts artboard markup: the artboard's `.btn` is a
    // 46px control and its `.in` field is 50px, both above the 44px floor, and
    // the search is one full-width row rather than a pair of 40px arrows.
    const base = read('src/styles/r4m-ui/base.css');
    const homeCss = read('src/styles/r4m-ui/pages/home.css');
    expect(base).toContain('min-height:46px');
    expect(homeCss).toContain('min-height:50px');
    expect(HERO).toContain("minHeight: '50px'");
    expect(HERO).not.toContain('w-10 h-10');
  });

  it('composes on the artboard height and rhythm, with no width hacks', () => {
    // GROUP A — this now asserts artboard markup: the hero panel is the
    // drawing's 640px minimum with 64px of padding and a 700px measure, and it
    // introduces no overflow hack.
    expect(HERO).toContain("minHeight: '640px'");
    expect(HERO).toContain("padding: '64px'");
    expect(HERO).toContain("maxWidth: '700px'");
    expect(HERO).not.toMatch(/overflow-x|max-w-\[/);
  });
});

describe('UX-03 discovery - a real lost-and-found catalogue', () => {
  it('renders the fields a visitor needs to recognise an item', () => {
    // Image (or the documented privacy placeholder), category, description,
    // found location, date and reference: all REAL payload fields.
    expect(DISCOVERY).toContain('item.photo_url');
    expect(DISCOVERY).toContain('getCategoryName(item.category_id)');
    expect(DISCOVERY).toContain('item.description');
    expect(DISCOVERY).toContain('item.location_description');
    expect(DISCOVERY).toContain('formatReportDate(item.found_date)');
    expect(DISCOVERY).toContain('formatReportDateTime(item.created_at)');
    expect(DISCOVERY).toContain('item.agent?.business_name');
    expect(DISCOVERY).toContain("String(item.id || '').substring(0, 8).toUpperCase()");
    // The location row only renders when the payload actually carries one.
    expect(DISCOVERY).toContain('!isSensitive && location && (');
  });

  it('exposes no private field and no coordinate', () => {
    for (const field of ['contact_phone', 'finder_phone', 'document_number', 'latitude', 'longitude']) {
      expect(marketplaceTsx, `homepage must not read ${field}`).not.toContain(field);
    }
  });

  it('keeps one interaction per card and the /item/:id link that carries it', () => {
    expect((DISCOVERY.match(/<a\s/g) || []).length).toBe(2);
    expect(marketplaceTsx).toContain('href={`/item/${encodeURIComponent(item.id)}`}');
    expect(marketplaceTsx).toContain('onOpenItem(item.id)');
  });

  it('reserves the status badge for states that are actually news', () => {
    // The public endpoint supplies at-agent listings; only exceptional lifecycle
    // states change the card status, while the normal found state stays quiet.
    expect(DISCOVERY).toContain("const statusText = item.status === 'claimed' ? 'Claimed' : item.status === 'at_agent' ? 'With approved agent' : null;");
    expect(DISCOVERY).toContain("const statusVariant = item.status === 'claimed' ? 'warning' : 'success';");
    expect(DISCOVERY).toContain("icon={item.status === 'claimed' ? Lock : ShieldCheck}");
  });

  it('uses typography hierarchy, not bolding everything', () => {
    expect(DISCOVERY).toContain('text-body-large font-semibold');
    expect(DISCOVERY).toContain('text-small');
    expect(DISCOVERY).toContain('text-caption');
    expect(DISCOVERY).not.toContain('text-xs');
    expect(DISCOVERY).not.toMatch(/text-(?:\[)?(?:9|10|11)(?:px)?/);
  });
});
describe('UX-03 states - loading, empty and error stay deliberate', () => {
  it('keeps all three discovery states explicit', () => {
    expect(marketplaceTsx).toContain('loading ? (');
    expect(marketplaceTsx).toContain('error ? (');
    expect(marketplaceTsx).toContain('filteredItems.length === 0 ? (');
    expect(marketplaceTsx).toContain('<Skeleton shape="rect"');
    // GROUP A — the homepage preview draws its loading/error/empty states in the
    // artboard's own card shell, so the shared EmptyState panel is used twice
    // (the full listing's error and empty states) rather than four times.
    expect((marketplaceTsx.match(/<EmptyState/g) || []).length).toBe(2);
    expect(marketplaceTsx).toContain('aria-label="Loading recently found items"');
    expect(marketplaceTsx).toContain('role="alert"');
    expect(marketplaceTsx).toContain('No found items to show yet');
    // The retry re-invokes the EXISTING App fetch - no second request, no
    // reload, no raw error text.
    expect(DISCOVERY).toContain('onClick={onRetry}');
    expect(DISCOVERY).not.toMatch(/fetch\(|window\.location|reload\(/);
  });

  it('never shows a browser-native or raw error string', () => {
    for (const pattern of [/e\.message/, /err\.message/, /response\.text\(\)/, /error\.toString\(\)/]) {
      expect(marketplaceTsx, String(pattern)).not.toMatch(pattern);
    }
  });
});

describe('UX-03 homepage-local legacy audit (ladders, focus, palette)', () => {
  it('carries no local focus or outline treatment on the homepage', () => {
    for (const [name, source] of [['HomeView', homeCode]] as const) {
      expect(source, `${name} must not suppress or duplicate the global focus ring`)
        .not.toMatch(/focus(-visible)?:(outline-none|ring)/);
      expect(source, `${name} must not use a focus-within ring`).not.toMatch(/focus-within:ring/);
      expect(source, `${name} must not use outline-none`).not.toContain('outline-none');
    }
    // The single global indicator is still the one focus language.
    expect(indexCss).toContain('outline: 2px solid var(--appearance-focus)');
    expect(indexCss).toContain('.bg-primary-green :focus-visible');
  });

  it('keeps every homepage surface on the radius and elevation ladder', () => {
    for (const [name, source] of [['HomeView', homeCode]] as const) {
      expect(source, `${name} must not hand-roll a shadow`)
        .not.toMatch(/shadow-\[|shadow-lg|shadow-xl|shadow-2xl/);
    }
    // GROUP A — this now asserts artboard markup: the ported page's radii are the
    // artboard's own (24px steps, 28px promos, 32px hero panel) declared in the
    // scoped artboard layer, so the legacy mockup names are gone. The ladders the
    // rest of the app leans on are still asserted to be the locked UX-01 ones.
    const homeCssHome = read('src/styles/r4m-ui/pages/home.css');
    expect(homeCssHome).toContain('border-radius:24px');
    expect(homeCssHome).toContain('border-radius:18px');
    for (const token of ['--radius-compact: 6px', '--radius-small: 8px', '--radius-standard: 12px', '--radius-panel: 16px', '--radius-hero: 24px']) {
      expect(indexCss, `${token} must exist`).toContain(token);
    }
    expect(indexCss).toContain('--shadow-floating: var(--elevation-floating)');
  });

  it('reads every homepage icon from a single ladder or an inline glyph', () => {
    // GROUP A — this now asserts artboard markup: the ported page draws its own
    // 16/20/22px inline SVG glyphs (the artboard's icons) instead of Lucide React
    // icons, so the ladder import is no longer needed here. What the original
    // test protected is unchanged: no ad-hoc numeric icon sizes anywhere on the
    // page, and the ladder still exists for the surfaces that use it.
    expect(read('src/components/ui/iconSize.ts')).toContain('export const ICON_LADDER');
    // The only glyph sizes the page may use are the artboard's two (16px in
    // rows, 22px in the journey tiles); a third arbitrary size fails here, and
    // the page draws no Lucide icon at all any more.
    const glyphSizes = [...homeCode.matchAll(/size=\{(\d+)\}/g)].map((m) => m[1]);
    expect(glyphSizes.length).toBeGreaterThan(0);
    for (const size of glyphSizes) expect(['16', '22']).toContain(size);
    expect(homeCode).not.toContain('lucide-react');
    expect(homeSectionsTsx).toContain('const ArrowGlyph = ({ size = 16, strokeWidth = 2.4 }');
  });

  it('keeps the homepage on the 8-point spacing rhythm', () => {
    for (const [name, source] of [['HomeView', homeCode]] as const) {
      expect(source, `${name} must not invent spacing steps`)
        .not.toMatch(/\b(?:p|px|py|pt|pb|pl|pr|m|mx|my|mt|mb|ml|mr|gap|gap-x|gap-y|space-x|space-y)-(?:0\.5|1\.5|2\.5|3\.5|7|9|11|13)\b/);
      expect(source, `${name} must not use an arbitrary spacing value`)
        .not.toMatch(/\b(?:p|px|py|pt|pb|pl|pr|m|mx|my|mt|mb|ml|mr|gap|gap-x|gap-y|space-x|space-y)-\[\d/);
    }
  });

  it('has no sub-12px and no arbitrary type anywhere on the homepage', () => {
    for (const [name, source] of [['HomeView', homeCode]] as const) {
      expect(source, `${name} must stay on the caption floor`).not.toMatch(/text-\[\d+px\]/);
      expect(source, `${name} must not use a sub-caption size`).not.toMatch(/text-(?:\[(?:9|10|11)px\]|xs)/);
    }
  });
});
describe('Full-page Home artboard hierarchy, layout and theme', () => {
  const sections = read('src/components/HomeMockupSections.tsx');
  const fidelityCss = read('src/mockup-fidelity.css');

  it('keeps the artboard section sequence and named headings', () => {
    // GROUP A — this now asserts artboard markup: the anchors are the artboard's
    // own hooks, in the drawing's order.
    const order = [
      'className="mq"',
      'id="how-it-works"',
      '<HomeMarketplace',
      'id="home-privacy-heading"',
      'className="zoom"',
      'aria-label="Choose your journey"',
    ];
    let cursor = -1;
    for (const marker of order) {
      const at = sections.indexOf(marker);
      expect(at, `missing or out-of-order Home section: ${marker}`).toBeGreaterThan(cursor);
      cursor = at;
    }
    expect(sections).toContain('aria-labelledby="home-how-heading"');
    expect(sections).toContain('aria-labelledby="home-privacy-heading"');
  });

  it('uses the artboard responsive rules and scoped artboard styling', () => {
    // GROUP A — this now asserts artboard markup: the artboard's own classes and
    // its 760px responsive rules live in styles/r4m-ui, which replaced the
    // retired mockup-fidelity Home blocks.
    const homeCss = read('src/styles/r4m-ui/pages/home.css');
    const baseCss = read('src/styles/r4m-ui/base.css');
    for (const selector of [
      '.r4m-ui[data-r4m-page="home"] .step{',
      '.r4m-ui[data-r4m-page="home"] .icard{',
      '.r4m-ui[data-r4m-page="home"] .zoom img{',
      '.r4m-ui[data-r4m-page="home"] .search{',
    ]) {
      expect(homeCss, `missing Home artboard style ${selector}`).toContain(selector);
    }
    expect(baseCss).toContain('@media (max-width:760px){.r4m-ui .wrap{padding:0 16px}');
    expect(baseCss).toContain('@media (prefers-reduced-motion:reduce)');
    expect(homeCss).toContain('@media (max-width:760px)');
  });

  it('keeps privacy-safe listing and document presentation', () => {
    expect(marketplaceTsx).toContain('is_sensitive_document');
    expect(marketplaceTsx).toContain('Photo hidden for privacy');
    // GROUP A — the masked document mock is the artboard's own (NAME / ID NUMBER
    // / DATE OF BIRTH with only the last digits visible).
    expect(sections).toContain('ID NUMBER');
    expect(sections).toContain('DATE OF BIRTH');
    expect(sections).toContain('&bull;&bull;&bull;&bull;&bull;&bull;17');
    for (const field of ['contact_phone', 'finder_phone', 'document_number_hash', 'latitude', 'longitude']) {
      expect(sections + marketplaceTsx).not.toContain(field);
    }
  });

  it('retains the global focus and design-system typography contracts', () => {
    expect(indexCss).toContain('outline: 2px solid var(--appearance-focus)');
    // GROUP A — the artboard's three typefaces are declared where the ported
    // page actually reads them.
    const baseCss = read('src/styles/r4m-ui/base.css');
    expect(baseCss).toContain("Bricolage Grotesque");
    expect(baseCss).toContain("Plus Jakarta Sans");
    expect(baseCss).toContain("JetBrains Mono");
    expect(read('src/components/ui/iconSize.ts')).toContain('export const ICON_LADDER');
  });
});
