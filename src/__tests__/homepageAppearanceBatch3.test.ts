// RETURN4ME HOMEPAGE BATCH 3 — appearance and theme contracts for the
// current full-page PNG composition. The hero remains in HomeView; the lower
// artboard is composed by HomeMockupSections and HomeMarketplace.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';

const read = (p: string) => readFileSync(join(process.cwd(), 'src', p), 'utf8');
const HOME = read('components/HomeView.tsx');
const SECTIONS = read('components/HomeMockupSections.tsx');
const MARKETPLACE = read('components/HomeMarketplace.tsx');
const code = [HOME, SECTIONS, MARKETPLACE].join('\n').replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/^[ \t]*\/\/.*$/gm, ' ');
const CSS = read('index.css');
const MOCKUP_CSS = read('mockup-fidelity.css');

describe('HOMEPAGE BATCH 3 — current artboard appearance contracts', () => {
  it('renders the hero and every artboard-defined page surface', () => {
    // GROUP A — this now asserts artboard markup. The hero is the artboard's
    // `.wrap` + 32px panel with `.heroimg`/`.scrim`, and the page's surfaces are
    // the artboard's own classes (`.mq`, `.step`, `.icard`, `.zoom`) declared in
    // styles/r4m-ui, which replaced the retired mockup-fidelity Home blocks.
    const base = read('styles/r4m-ui/base.css');
    const home = read('styles/r4m-ui/pages/home.css');
    expect(HOME).toContain('className="heroimg"');
    expect(HOME).toContain('className="scrim"');
    expect(HOME).toContain('className="search rv d3"');
    for (const selector of ['.r4m-ui .media{', '.r4m-ui .icard:hover', '.r4m-ui .facts{', '.r4m-ui .agent{', '.r4m-ui .ifoot{']) {
      expect(base, selector).toContain(selector);
    }
    for (const selector of ['.r4m-ui[data-r4m-page="home"] .mq{', '.r4m-ui[data-r4m-page="home"] .step{', '.r4m-ui[data-r4m-page="home"] .icard{', '.r4m-ui[data-r4m-page="home"] .zoom img{']) {
      expect(home, selector).toContain(selector);
    }
  });

  it('keeps the appearance system wired to the shared theme, with no second theme in the page', () => {
    // GROUP A — this now asserts artboard markup. The ported Home page is drawn
    // on the artboard's FIXED brand palette (cream page, dark green panels), so
    // it no longer threads the semantic appearance tokens through its own
    // classes; the theme system itself is untouched and still drives the shell.
    // What the original assertion protected is unchanged: ONE appearance state,
    // owned by index.css and the App-level preference, with no second copy in
    // the page.
    for (const token of ['--appearance-background', '--appearance-surface', '--appearance-text-primary', '--appearance-text-muted', '--appearance-border', '--appearance-primary', '--appearance-accent']) {
      expect(CSS, token).toContain(token);
    }
    expect(CSS).toContain("html[data-theme='dark']");
    expect(read('utils/appearancePreference.ts')).toContain('return4me.appearance');
    // The shell still consumes that one state.
    const app = read('App.tsx');
    expect(app).toContain('appearance={appearancePreference}');
    expect(app).toContain('setAppearance={setAppearancePreference}');
  });

  it('uses the approved brand palette and restrained status accents', () => {
    // GROUP A — this now asserts artboard markup: the palette is asserted on the
    // artboard layer that draws the page, and the hero scrim is the artboard's
    // `.scrim` class.
    const base = read('styles/r4m-ui/base.css');
    const home = read('styles/r4m-ui/pages/home.css');
    expect(base + home).toContain('#0B3B26');
    expect(base + home).toContain('#EA7A1C');
    expect(base + home).toContain('#F7F4EC');
    expect(base + home).toContain('#E4DDCC');
    expect(home).toContain('.r4m-ui[data-r4m-page="home"] .scrim{position:absolute;inset:0;background:linear-gradient(90deg,rgba(7,33,21,.92)');
    expect(HOME).toContain('className="scrim"');
  });

  it('does not introduce a second appearance state in HomeView', () => {
    expect(code).not.toMatch(/useState\s*[<(][^)]*(appearance|theme)/i);
    expect(code).not.toMatch(/localStorage/);
    expect(code).not.toMatch(/data-theme/);
    expect(code).not.toMatch(/AppearanceControl|AppearancePreference/);
  });

  it('keeps the reduced-motion contract while the hero is the artboard still', () => {
    // GROUP A — this now asserts artboard markup. The artboard has ONE hero
    // (no carousel), so the carousel contracts are superseded: the hero is a
    // still photograph with an alt text. The accessibility contract that
    // remains — and that this test still guards — is reduced motion: the page
    // reads the preference, the artboard's entrance/float animation is switched
    // off by CSS, and the in-page scroll honours the same preference.
    expect(HOME).toContain("matchMedia('(prefers-reduced-motion: reduce)')");
    expect(HOME).toContain("behavior: reducedMotion ? 'auto' : 'smooth'");
    expect(HOME).toContain('decoding="async"');
    expect(HOME).toContain('alt="A passer-by picking up a Kenyan national ID card from a Nairobi pavement"');
    const base = read('styles/r4m-ui/base.css');
    expect(base).toContain('@media (prefers-reduced-motion:reduce){.r4m-ui, .r4m-ui *, .r4m-ui *::before, .r4m-ui *::after{animation:none!important;transition:none!important}}');
    // ...and the carousel really is gone, not merely unasserted.
    expect(HOME).not.toContain('aria-roledescription="carousel"');
    expect(HOME).not.toContain('role="tablist"');
  });

  it('pins the complete artboard homepage section order', () => {
    const order = [
      'className="mq"',
      'id="how-it-works"',
      '<HomeMarketplace',
      'id="home-privacy-heading"',
      'className="zoom"',
      'aria-label="Choose your journey"',
    ];
    let previous = -1;
    for (const marker of order) {
      const position = SECTIONS.indexOf(marker);
      expect(position, marker).toBeGreaterThan(previous);
      previous = position;
    }
  });

  it('preserves the three existing public journeys', () => {
    for (const view of ['owner', 'finder', 'becomeAgent']) {
      expect(code).toContain(`setView('${view}')`);
    }
  });
});
