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
const slideStart = homeCode.indexOf('const slides: HeroSlide[] = [');
const slideEnd = homeCode.indexOf('];', slideStart) + 2;
const slides = homeCode.slice(slideStart, slideEnd);
const heroStart = homeCode.indexOf('aria-roledescription="carousel"');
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
    expect(slides).toContain('Recovery is not guaranteed.');
    expect(slides).toContain('cannot guarantee that an item will be recovered.');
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
  it('shows both customer journeys on all four hero slides', () => {
    expect((slides.match(/primary: \{ label: t\.ownerBtn, view: 'owner' \}/g) || [])).toHaveLength(4);
    expect((slides.match(/secondary: \{ label: t\.finderBtn, view: 'finder' \}/g) || [])).toHaveLength(4);
  });

  it('keeps agent recruitment on its dedicated public section', () => {
    expect(slides).not.toContain("view: 'becomeAgent'");
    expect(homeCode).toContain("setView('becomeAgent')");
    expect(homeCode).not.toContain("setView('agent')");
    expect(homeCode).not.toContain("setView('admin')");
  });

  it('keeps the primary actions in a responsive stacked-to-row layout', () => {
    expect(hero).toContain('mt-6 flex flex-col gap-3 sm:flex-row');
    expect(hero).toContain('size="lg"');
  });
});

describe('Homepage Batch 6 — hero loading and motion controls', () => {
  it('does not assign image URLs to inactive hero slides', () => {
    expect(hero).toContain('srcSet={active ?');
    expect(hero).toContain('src={active ?');
    expect(hero).toContain("loading={active ? 'eager' : 'lazy'}");
    expect(hero).toContain("fetchPriority={active ? 'high' : 'low'}");
    expect(hero).toContain('decoding="async"');
  });

  it('provides an accessible pause and resume control', () => {
    expect(hero).toContain("rotationStopped ? 'Resume slide rotation' : 'Pause slide rotation'");
    expect(hero).toContain('aria-pressed={rotationStopped}');
    expect(hero).toContain('disabled={reducedMotion}');
    expect(hero).toContain('aria-label={reducedMotion');
  });

  it('reacts when the operating-system reduced-motion preference changes', () => {
    expect(homeCode).toContain("preference.addEventListener('change', syncPreference)");
    expect(homeCode).toContain("preference.removeEventListener('change', syncPreference)");
    expect(homeCode).toContain('if (reducedMotion || rotationPaused || rotationStopped) return;');
  });
});

describe('Homepage clarity — privacy and safe handovers', () => {
  const sections = stripComments(read('src/components/HomeMockupSections.tsx'));

  it('states the concrete privacy protections shown in the new Home artboard', () => {
    expect(sections).toContain('Your documents stay private, even while they’re listed.');
    expect(sections).toContain('IDs, passports, logbooks and certificates are never shown publicly.');
    expect(sections).toContain('Names and numbers shown only as few characters');
    expect(sections).toContain('Agents match your national ID');
    expect(sections).toContain('What you tell us to match your item is never published.');
    expect(sections).not.toContain('Because getting something back matters.');
  });

  it('does not add an FAQ or extra section outside the supplied Home artboard', () => {
    expect(sections).not.toContain('<details');
    expect(sections).not.toContain('Questions people often ask');
    expect(sections).toContain('r4m-home-privacy');
    expect(sections).toContain('r4m-home-promos');
    expect(sections).toContain('r4m-home-journey-ctas');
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
