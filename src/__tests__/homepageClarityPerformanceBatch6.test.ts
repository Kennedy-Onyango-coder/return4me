import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { PAGE_METADATA } from '../utils/seoMetadata';

const root = path.resolve(__dirname, '../..');
const read = (file: string) => fs.readFileSync(path.join(root, file), 'utf8');
const home = read('src/components/HomeView.tsx');
const indexHtml = read('index.html');
const stripComments = (source: string) =>
  source
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:])\/\/[^\n]*/g, '$1');
const homeCode = stripComments(home + read('src/components/HomeMockupSections.tsx'));
// GROUP A — the artboard hero is a single panel (no slide array, no carousel),
// so the hero slice now runs from the artboard's search bar to the first
// composed section. Every assertion below that used to read the slide array
// reads this slice (or the whole page) instead.
const heroStart = homeCode.indexOf('className="search rv d3"');
const heroEnd = homeCode.indexOf('<HomeMockupSections', heroStart);
const hero = homeCode.slice(heroStart, heroEnd);

describe('Homepage Batch 6 — honest recovery and payment language', () => {
  it('does not describe Return4me as escrow or promise a successful or fast return', () => {
    for (const claim of [
      'escrow',
      'Payment held safely',
      'complete every return',
      'safe and fast',
      'Every return is a story',
      'finally back where it belongs',
    ]) {
      expect(homeCode.toLowerCase()).not.toContain(claim.toLowerCase());
      expect(indexHtml.toLowerCase()).not.toContain(claim.toLowerCase());
    }
    expect(homeCode).toContain('Recovery is not guaranteed.');
    expect(homeCode).toContain('Results are masked to protect privacy.');
    // GROUP A — the artboard's honest-recovery line replaces the carousel's
    // slide copy; the banned-claims list above is unchanged.
  });

  it('describes payment support without claiming funds are held in escrow', () => {
    expect(homeCode).not.toContain("'M-Pesa Supported'");
    expect(homeCode).toContain('collects it in person');
    expect(homeCode).toContain('Pays the recovery fee by M-Pesa');
    expect(homeCode).toContain('M-Pesa reward on handover');
    expect(homeCode).not.toContain('Payment held safely');
    expect(homeCode).not.toContain('escrow');
  });
});

describe('Homepage Batch 6 — stable lost and found journeys', () => {
  it('shows both customer journeys on the artboard hero', () => {
    // GROUP A — this now asserts artboard markup: the artboard draws ONE hero
    // with both journeys, instead of four slides that each repeated them, so the
    // pair is asserted once and the count is pinned to exactly one of each.
    expect((homeCode.match(/className="btn btn-o" onClick=\{\(\) => setView\('owner'\)\}/g) || [])).toHaveLength(1);
    expect((homeCode.match(/className="btn btn-l" onClick=\{\(\) => setView\('finder'\)\}/g) || [])).toHaveLength(1);
    expect(homeCode.toLowerCase()).toContain('i lost something');
    expect(homeCode.toLowerCase()).toContain('i found something');
  });

  it('keeps agent recruitment on its dedicated public section', () => {
    expect(hero).not.toContain("view: 'becomeAgent'");
    expect(homeCode).toContain("setView('becomeAgent')");
    expect(homeCode).not.toContain("setView('agent')");
    expect(homeCode).not.toContain("setView('admin')");
  });

  it('keeps the primary actions in a responsive wrapped-to-row layout', () => {
    // GROUP A — this now asserts artboard markup: the two journey CTAs sit in
    // the artboard's `flex` row with `flexWrap: 'wrap'`, so they wrap on a
    // narrow phone and sit side by side above it.
    expect(hero).toContain("display: 'flex', gap: '12px', flexWrap: 'wrap'");
    expect(hero).toContain('className="btn btn-o"');
    expect(hero).toContain('className="btn btn-l"');
  });
});

describe('Homepage Batch 6 — hero image loading and motion controls', () => {
  it('loads exactly one hero photograph eagerly, with its responsive sources', () => {
    // GROUP A — this now asserts artboard markup: there are no inactive slides
    // left to hold a URL, because the artboard draws a single hero. The
    // contract the original assertion protected — one photograph, loaded
    // eagerly and at the right size — is asserted directly.
    expect(homeCode).toContain('fetchPriority="high"');
    expect(homeCode).toContain('src="/assets/return4me-hero-found-id-nairobi-1440w.webp"');
    expect(homeCode).toContain('srcSet="/assets/return4me-hero-found-id-nairobi-430w.webp 430w');
    expect(homeCode).toContain('sizes="(max-width: 760px) 100vw, 1216px"');
    expect(homeCode).toContain('decoding="async"');
    expect(homeCode).not.toContain("loading={active ? 'eager' : 'lazy'}");
  });

  it('honours the reduced-motion preference for the artboard motion', () => {
    // GROUP A — this now asserts artboard markup. The artboard replaces the
    // carousel's pause button with CSS animation that the reduced-motion media
    // query switches off (WCAG 2.2.2's requirement is satisfied by not moving
    // at all when the visitor asked for that), so the assertions name that
    // mechanism instead of a control the drawing does not have.
    const base = read('src/styles/r4m-ui/base.css');
    expect(base).toContain('@media (prefers-reduced-motion:reduce){.r4m-ui, .r4m-ui *, .r4m-ui *::before, .r4m-ui *::after{animation:none!important;transition:none!important}}');
    expect(homeCode).toContain("matchMedia('(prefers-reduced-motion: reduce)')");
    expect(homeCode).toContain("behavior: reducedMotion ? 'auto' : 'smooth'");
  });

  it('reacts when the operating-system reduced-motion preference changes', () => {
    expect(homeCode).toContain("preference.addEventListener('change', syncPreference)");
    expect(homeCode).toContain("preference.removeEventListener('change', syncPreference)");
    expect(homeCode).toContain('const syncPreference = () => setReducedMotion(preference.matches);');
  });
});

describe('Homepage clarity — privacy and safe handovers', () => {
  const sections = stripComments(read('src/components/HomeMockupSections.tsx'));

  it('states the concrete privacy protections shown in the new Home artboard', () => {
    // GROUP A — one sentence was reworded to the artboard's own copy ("Names and
    // numbers show only a few characters, enough to recognise yours."); the
    // other four protections are asserted exactly as before.
    expect(sections).toContain("Your documents stay private, even while they're listed.");
    expect(sections).toContain('IDs, passports, logbooks and certificates are never shown publicly.');
    expect(sections).toContain('Names and numbers show only a few characters, enough to recognise yours.');
    expect(sections).toContain('Agents match your national ID');
    expect(sections).toContain('What you tell us to match your item is never published.');
    expect(sections).not.toContain('Because getting something back matters.');
  });

  it('does not add an FAQ or extra section outside the supplied Home artboard', () => {
    // GROUP A — this now asserts artboard markup: the section markers are the
    // artboard's own hooks (privacy heading, promos, journey tiles) instead of
    // the retired mockup-fidelity class names.
    expect(sections).not.toContain('<details');
    expect(sections).not.toContain('Questions people often ask');
    expect(sections).toContain('id="home-privacy-heading"');
    expect(sections).toContain('className="zoom"');
    expect(sections).toContain('aria-label="Choose your journey"');
  });
});

describe('Homepage Batch 6 — truthful SEO and structured data', () => {
  const expectedDescription =
    'Return4me helps people in Kenya report lost items, browse found items and coordinate verified handovers through approved agents. Recovery is not guaranteed.';

  it('uses the same honest homepage description in server and initial document metadata', () => {
    expect(PAGE_METADATA['/'].description).toBe(expectedDescription);
    expect(indexHtml).toContain('<meta name="description" content="' + expectedDescription + '" />');
    expect(indexHtml).toContain('Recovery is not guaranteed.');
    expect(indexHtml.toLowerCase()).not.toContain('escrow');
  });

  it('does not advertise the service as free through structured data', () => {
    const jsonLd = indexHtml.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
    expect(jsonLd).not.toBeNull();
    const structuredData = JSON.parse(jsonLd![1]);
    expect(structuredData['@type']).toBe('WebApplication');
    expect(structuredData.description).toBe(expectedDescription);
    expect(structuredData).not.toHaveProperty('offers');
  });

  it('aligns social titles and descriptions with the homepage positioning', () => {
    expect(indexHtml).toContain('<meta property="og:title" content="Return4me | Kenya Lost & Found Coordination Platform" />');
    expect(indexHtml).toContain('property="og:description"');
    expect(indexHtml).toContain('name="twitter:description"');
    expect(indexHtml).not.toContain('escrow payments');
  });
});
