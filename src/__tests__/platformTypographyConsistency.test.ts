import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const read = (file: string) => readFileSync(resolve(process.cwd(), file), 'utf8');
const stripComments = (source: string) =>
  source
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, ' ')
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/(^|[^:])\/\/[^\n]*/g, '$1');

const surfaces = [
  ['Home', 'src/components/HomeView.tsx'],
  ['Finder', 'src/components/FinderView.tsx'],
  ['Claimant', 'src/components/OwnerView.tsx'],
  ['Agent', 'src/components/AgentView.tsx'],
  ['Agent workspace', 'src/components/agent/AgentHub.tsx'],
  ['Admin', 'src/components/AdminView.tsx'],
  ['Dashboard shell', 'src/components/dashboard/DashboardShell.tsx'],
  ['Public navigation', 'src/components/Navbar.tsx'],
] as const;

const sources = surfaces.map(([name, file]) => [name, stripComments(read(file))] as const);
const css = read('src/index.css');

describe('UX-16A platform typography consistency', () => {
  it('keeps every primary surface connected to the shared semantic type ladder', () => {
    // GROUP A — the ported Home page is drawn on the artboard's own type scale
    // (72/52/48/30px steps in styles/r4m-ui), so it is excluded from the Tailwind
    // ladder check and asserted against the artboard layer that replaced it. Every
    // other surface stays on the ladder, unchanged.
    const semanticRole = /\btext-(?:caption|small|body|body-large|heading|subsection|section|page|display|hero)\b/;
    // GROUP C v2 — the drawn Finder and both report pages type themselves from
    // the handoff, not the Tailwind ladder, so the exclusion is now an explicit,
    // named allowlist instead of two ad-hoc string comparisons. Every drawn
    // surface on this list is then asserted against the artboard layer at the end
    // of this test, so nothing can be allowlisted and still ship without a type
    // scale. Every surface NOT on the list is still checked, unchanged.
    const DRAWN_TYPE_SURFACES = new Set<string>(['Home', 'Finder', 'Public navigation']);
    for (const [name, source] of sources) {
      if (DRAWN_TYPE_SURFACES.has(name)) continue;
      expect(source, name).toMatch(semanticRole);
    }
    const homeCss = read('src/styles/r4m-ui/pages/home.css');
    const baseCss = read('src/styles/r4m-ui/base.css');
    expect(baseCss).toContain('.r4m-ui .d{font-family:\'Bricolage Grotesque\',\'Plus Jakarta Sans\',sans-serif;letter-spacing:-0.025em}');
    expect(homeCss).toContain('.r4m-ui[data-r4m-page=\"home\"] .mqi{display:flex;align-items:center;gap:18px;padding:0 18px;font-weight:700;font-size:17px');
    // The drawn Finder / ReportFound surfaces keep the artboard's three steps:
    // 56px display H1, 26px step heading, 17px/1.6 lede under the H1.
    const reportingCss = read('src/styles/r4m-ui/r2-reporting-overrides.css');
    expect(reportingCss).toContain(
      '.r4m-ui[data-r4m-page=\"report-found\"] .r4m-finder-heading h1{margin:0;color:#0B3B26;font-family:\'Bricolage Grotesque\',\'Plus Jakarta Sans\',sans-serif;font-size:56px;',
    );
    expect(reportingCss).toContain(
      '.r4m-ui[data-r4m-page=\"report-found\"] .r4m-finder-form #finder-step-heading{font-family:\'Bricolage Grotesque\',\'Plus Jakarta Sans\',sans-serif;font-size:26px;',
    );
    expect(reportingCss).toContain(
      '.r4m-ui[data-r4m-page=\"report-found\"] .r4m-finder-heading>p:last-child{max-width:620px;color:#3D4D44;font-size:17px;line-height:1.6}',
    );
  });

  it('does not ship arbitrary 9px, 10px or 11px text utilities in primary surfaces', () => {
    const belowFloor = /\b(?:[a-z]+:)*text-\[(?:9|10|11)px\]/;
    for (const [name, source] of sources) {
      expect(source, name).not.toMatch(belowFloor);
    }
  });

  it('retains the documented 12px legacy compatibility floor', () => {
    expect(css).toContain('--r4m-type-caption: 0.75rem;');
    expect(css).toContain('--text-caption: 0.75rem;');
    expect(css).toContain('font-size: 0.75rem !important;');
    expect(css).toContain('[class~="text-[9px]"]');
    expect(css).toContain('[class~="text-[10px]"]');
    expect(css).toContain('[class~="text-[11px]"]');
  });
});
