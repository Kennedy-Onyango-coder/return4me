import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const css = readFileSync('src/index.css', 'utf8');
const html = readFileSync('index.html', 'utf8');
const designSystem = readFileSync('docs/design-system.md', 'utf8');

describe('approved mockup typography foundation', () => {
  it('loads the exact heading, body and technical typefaces used by the artboards', () => {
    expect(html).toContain('family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,600;12..96,700;12..96,800');
    expect(html).toContain('family=Plus+Jakarta+Sans:wght@400;500;600;700;800');
    expect(html).toContain('family=JetBrains+Mono:wght@400;500;600');
  });

  it('keeps body text in Plus Jakarta Sans and applies Bricolage Grotesque to semantic headings', () => {
    expect(css).toContain('--font-sans: "Plus Jakarta Sans"');
    expect(css).toContain('--font-heading: "Bricolage Grotesque", "Plus Jakarta Sans"');
    expect(css).toContain('h1, h2, h3, h4, h5, h6 {\n  font-family: var(--font-heading);');
    expect(css).toContain('body {\n  background-color: var(--appearance-background);\n  font-family: var(--font-sans);');
  });

  it('documents the approved heading/body typeface pairing as the design-system contract', () => {
    expect(designSystem).toContain('Bricolage Grotesque');
    expect(designSystem).toContain('Plus Jakarta Sans');
    expect(designSystem).toContain('--font-heading');
  });
});
