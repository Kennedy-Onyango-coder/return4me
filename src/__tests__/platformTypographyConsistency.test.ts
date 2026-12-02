import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const read = (file: string) => readFileSync(resolve(process.cwd(), file), 'utf8');
const stripComments = (source: string) =>
  source
    .replace(/\\{\\/\\*[\\s\\S]*?\\*\\//g, ' ')
    .replace(/\\/\\*[\\s\\S]*?\\*\\//g, ' ')
    .replace(/(^|[^:])\\/\\/[^\\n]*/g, '$1');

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
    const semanticRole = /\\btext-(?:caption|small|body|body-large|heading|subsection|section|page|display|hero)\\b/;
    for (const [name, source] of sources) {
      expect(source, name).toMatch(semanticRole);
    }
  });

  it('does not ship arbitrary 9px, 10px or 11px text utilities in primary surfaces', () => {
    const belowFloor = /\\b(?:[a-z]+:)*text-\\[(?:9|10|11)px\\]/;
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
