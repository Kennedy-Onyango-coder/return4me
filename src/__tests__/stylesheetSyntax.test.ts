import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import postcss from 'postcss';

const stylesRoot = path.resolve(__dirname, '../styles');

function collectCssFiles(directory: string): string[] {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const absolute = path.join(directory, entry.name);
    if (entry.isDirectory()) return collectCssFiles(absolute);
    return entry.isFile() && entry.name.endsWith('.css') ? [absolute] : [];
  });
}

const cssFiles = collectCssFiles(stylesRoot);

describe('stylesheet syntax integrity', () => {
  it('discovers every stylesheet under src/styles', () => {
    expect(cssFiles.length).toBeGreaterThan(0);
  });

  it.each(cssFiles)('parses balanced CSS braces in %s', (file) => {
    const source = fs.readFileSync(file, 'utf8');
    expect(() => postcss.parse(source, { from: file })).not.toThrow();
  });
});
