import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const html = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8');
const css = readFileSync(resolve(process.cwd(), 'src/index.css'), 'utf8');

describe('Return4me typography foundation', () => {
  it('loads the established brand typefaces with swap instead of a CSS @import', () => {
    expect(html).toContain('family=Plus+Jakarta+Sans');
    expect(html).toContain('family=JetBrains+Mono');
    expect(html).toContain('display=swap');
    expect(css).not.toMatch(/@import\s+url\([^)]*fonts\.googleapis\.com/i);
  });

  it('keeps body copy at a readable 15px baseline and declares named hierarchy roles', () => {
    expect(css).toContain('--r4m-type-body: 0.9375rem');
    expect(css).toContain('font-size: var(--r4m-type-body)');
    for (const role of ['caption', 'small', 'body', 'lead', 'section', 'page', 'display']) {
      expect(css).toContain(`.r4m-type-${role}`);
    }
  });

  it('normalises legacy 9–11px micro-labels to the 12px minimum', () => {
    expect(css).toContain('[class~="text-[9px]"]');
    expect(css).toContain('[class~="text-[10px]"]');
    expect(css).toContain('[class~="text-[11px]"]');
    expect(css).toContain('font-size: 0.75rem !important');
  });
});
