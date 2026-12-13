#!/usr/bin/env node
/**
 * Print every 60px band above the unchanged design-parity threshold.
 *
 * Run after design-parity.mjs:
 *   node artifacts/parity-lines.mjs --state BecomeAgent--default
 *   node artifacts/parity-lines.mjs --state BecomeAgent--default --threshold 2
 *
 * This is diagnostic only. It never changes a threshold, mask, reference, or
 * parity result; the design-parity runner remains the authoritative gate.
 */
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const value = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};
const stateFilter = value('--state', '');
const threshold = Number(value('--threshold', '2'));
if (!Number.isFinite(threshold) || threshold < 0) {
  throw new Error('--threshold must be a non-negative percentage');
}

const reportPath = path.resolve('artifacts/design-parity/results.json');
if (!fs.existsSync(reportPath)) {
  console.error('No parity band report was produced; the design-parity runner did not complete.');
  process.exit(0);
}
const results = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
const selected = results.filter((result) => !stateFilter || result.id.startsWith(stateFilter));
if (!selected.length) {
  throw new Error(`No parity results matched state "${stateFilter}".`);
}

let count = 0;
for (const result of selected) {
  const bands = (result.bands || []).filter((band) => band.pct > threshold);
  console.log(`\n${result.id} — ${result.status} — ${result.diff || 'not measured'}`);
  if (!bands.length) {
    console.log(`  no 60px band exceeds ${threshold.toFixed(2)}%`);
    continue;
  }
  for (const band of bands.sort((a, b) => a.y0 - b.y0)) {
    console.log(`  y=${band.y0}-${band.y1}: ${band.pct.toFixed(2)}% pixels differ`);
    const describe = (element) => {
      const label = [element.tag, element.className, element.id && `#${element.id}`].filter(Boolean).join('.');
      return `${label} @${element.x},${element.y} ${element.width}x${element.height}px ${element.fontSize}/${element.lineHeight} bg=${element.background} border=${element.border} radius=${element.radius} — ${element.text}`;
    };
    const priority = (element) => /ba-|lift|nav|foot|wrap|btn/.test(element.className || '') ? 0 : 1;
    for (const [side, key] of [['REF', 'refElements'], ['LIVE', 'liveElements']]) {
      const overlaps = (result[key] || [])
        .filter((element) => element.y < band.y1 && element.y + element.height > band.y0)
        .sort((a, b) => priority(a) - priority(b) || (a.width * a.height) - (b.width * b.height))
        .slice(0, 6);
      for (const element of overlaps) console.log(`    ${side}: ${describe(element)}`);
    }
    count += 1;
  }
}
console.log(`\n${count} band(s) exceed ${threshold.toFixed(2)}%.`);
