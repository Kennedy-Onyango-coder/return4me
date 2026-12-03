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
const homeCode = stripComments(home);
const slideStart = homeCode.indexOf('const slides: HeroSlide[] = [');
const slideEnd = homeCode.indexOf('const steps = [');
const slides = homeCode.slice(slideStart, slideEnd);
const heroStart = homeCode.indexOf('aria-roledescription="carousel"');
const heroEnd = homeCode.indexOf('Vetted Agents Only');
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
    expect(homeCode).toContain("'In-person handovers'");
    expect(homeCode).toContain('M-Pesa supports applicable fees.');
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

describe('Homepage clarity — trust, privacy and direct answers', () => {
  const faqStart = homeCode.indexOf('aria-labelledby="faq-heading"');
  const faqEnd = homeCode.indexOf('aria-labelledby="final-cta-heading"', faqStart);
  const faq = homeCode.slice(faqStart, faqEnd);
  const trustStart = homeCode.indexOf('aria-labelledby="platform-heading"');
  const trustEnd = homeCode.indexOf('aria-labelledby="roles-heading"', trustStart);
  const trust = homeCode.slice(trustStart, trustEnd);

  it('keeps the hero still by default and leaves slide changes under visitor control', () => {
    expect(homeCode).toContain('const [rotationStopped, setRotationStopped] = useState(true)');
    expect(homeCode).toContain('setRotationStopped((stopped) => !stopped)');
  });

  it('replaces repeated marketing copy with specific privacy and safety commitments', () => {
    expect(trust).toContain('Your details are not a public listing.');
    expect(trust).toContain('Sensitive document names and original photos stay private');
    expect(trust).toContain('Finder and claimant contact details are not published');
    expect(trust).toContain('Ownership checks take place through the private claim process');
    expect(homeCode).not.toContain('Because getting something back matters.');
    expect(homeCode).not.toContain('returns-heading');
  });

  it('provides an accessible native accordion with answers grounded in current behaviour', () => {
    expect(faq).toContain('<details');
    expect(faq).toContain('<summary');
    expect(faq).toContain('What should I do if I have lost an item?');
    expect(faq).toContain('Are identification documents shown publicly?');
    expect(faq).toContain('Can I contact the Finder or Agent directly?');
    expect(faq).toContain('Any applicable claim fee is shown in the payment step before you pay.');
    expect(faq).toContain('an item may not be found or returned');
    expect(faq).toContain('Who operates Return4me?');
    expect(faq).toContain('Elligrace Technologies Limited');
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
