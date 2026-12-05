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
const code = [HOME, SECTIONS, MARKETPLACE].join('\n').replace(/\\/\*[\\s\\S]*?\\*\\//g, ' ').replace(/^[ \\t]*\\/\\/.*$/gm, ' ');
const CSS = read('index.css');
const MOCKUP_CSS = read('mockup-fidelity.css');

describe('HOMEPAGE BATCH 3 — current artboard appearance contracts', () => {
  it('renders the hero and every PNG-defined page surface', () => {
    expect(HOME).toContain('r4m-public-hero');
    for (const selector of ['.r4m-home-how', '.r4m-home-marketplace-preview', '.r4m-home-privacy', '.r4m-home-promos', '.r4m-home-journey-ctas']) {
      expect(MOCKUP_CSS, selector).toContain(selector);
    }
  });

  it('keeps semantic appearance tokens wired to the shared theme system', () => {
    for (const token of ['--appearance-background', '--appearance-surface', '--appearance-text-primary', '--appearance-text-muted', '--appearance-border', '--appearance-primary', '--appearance-accent']) {
      expect(code).toContain(token);
      expect(CSS + MOCKUP_CSS, token).toContain(token);
    }
    expect(CSS).toContain("html[data-theme='dark']");
    expect(read('utils/appearancePreference.ts')).toContain('return4me.appearance');
  });

  it('uses the approved brand palette and restrained status accents', () => {
    expect(MOCKUP_CSS).toContain('#0B3B26');
    expect(MOCKUP_CSS).toContain('#EA7A1C');
    expect(MOCKUP_CSS).toContain('#F7F4EC');
    expect(MOCKUP_CSS).toContain('#E4DDCC');
    expect(code).toContain('r4m-hero-scrim');
  });

  it('does not introduce a second appearance state in HomeView', () => {
    expect(code).not.toMatch(/useState\\s*[<(][^)]*(appearance|theme)/i);
    expect(code).not.toMatch(/localStorage/);
    expect(code).not.toMatch(/data-theme/);
    expect(code).not.toMatch(/AppearanceControl|AppearancePreference/);
  });

  it('keeps the existing reduced-motion and hero carousel accessibility contracts', () => {
    expect(HOME).toContain("matchMedia('(prefers-reduced-motion: reduce)')");
    expect(HOME).toContain('motion-reduce:transition-none');
    expect(HOME).toContain('aria-roledescription="carousel"');
    expect(HOME).toContain('role="tablist"');
    expect(HOME).toContain('aria-selected={i === current}');
    expect(HOME).toContain('aria-hidden={active ? undefined : true}');
    expect(HOME).toContain("loading={active ? 'eager' : 'lazy'}");
    expect(HOME).toContain('decoding="async"');
  });

  it('pins the complete PNG homepage section order', () => {
    const order = [
      'r4m-home-category-ticker',
      'id="how-it-works"',
      '<HomeMarketplace',
      'r4m-home-privacy',
      'r4m-home-promos',
      'r4m-home-journey-ctas',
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
