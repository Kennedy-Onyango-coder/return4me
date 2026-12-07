import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// Line endings are normalised at the read (same reason as
// finderJourneyAccessibilityFJ02C.test.ts): the checkout is CRLF, the pins are
// written with '\n', and a multi-line pin would otherwise compare CRLF bytes
// against LF literals and report a snippet that is in fact present. Normalising
// cannot weaken a pin.
const read = (path: string) =>
  readFileSync(resolve(process.cwd(), path), 'utf8').replace(/\r\n/g, '\n');

describe('R2 full-page reporting artboard wiring', () => {
  const app = read('src/App.tsx');
  const finder = read('src/components/FinderView.tsx');
  const tracking = read('src/components/FinderTrackingView.tsx');
  const lostWizard = read('src/components/customer/LostReportWizard.tsx');
  const lostCss = read('src/styles/r4m-ui/pages/report-lost.css');
  const foundCss = read('src/styles/r4m-ui/pages/report-found.css');
  const reportingOverrides = read('src/styles/r4m-ui/r2-reporting-overrides.css');

  it('scopes all three reporting routes to their page-level artboard roots', () => {
    expect(app).toContain('<R4mPage page="report-lost" className="r4m-report-lost-page">');
    expect(app).toContain('<R4mPage page="report-found" className="r4m-report-found-page">');
    expect(app).toContain('<FinderTrackingView /></R4mPage>');
    expect(tracking).toContain('revoke');
  });

  it('animates the complete page and active stage with the handoff easing', () => {
    expect(reportingOverrides).toContain('animation:r4m-report-lost-page-enter .6s cubic-bezier(.2,.7,.2,1) both');
    expect(reportingOverrides).toContain('animation:r4m-report-found-page-enter .6s cubic-bezier(.2,.7,.2,1) both');
    // GROUP C v2 — each stage section carries the enter animation's `rv` class
    // and the drawing's own 30px/gap-20 stack, which replaced the old
    // `space-y-5 rv` utility stack when the cards moved onto the artboard's
    // geometry. The hook is the same one; only its companion style changed.
    expect(finder).toContain('className="rv" style={STACK_20}');
    expect(finder).toContain('r4m-finder-success rv');
    expect(finder).toContain('className="r4m-artboard-stepper"');
    expect(lostWizard).toContain('className="r4m-artboard-stepper"');
    expect(lostWizard).toContain('className="rv" style={STACK_20}');
    // GROUP C v2 — the category tiles are the drawing's `.tile` chips inside the
    // artboard's own auto-fill grid. That grid used to hang off the
    // `r4m-lost-category-grid` hook in the reporting overrides; it is now the
    // component's `TILE_GRID` style (the same 150px minimum and 10px gap) and
    // `pages/report-lost.css` styles `.tile` page-scoped, so the removed class is
    // no longer what makes the grid a grid — the pins follow the markup that does.
    expect(lostWizard).toContain('style={TILE_GRID}');
    expect(lostWizard).toContain("className={selected ? 'tile on' : 'tile'}");
    // GROUP C v2 — the drop panel is the drawing's `.drop` block with its own
    // camera glyph (`.r4m-finder-drop-icon`) and the drawn prompt inside it, in
    // place of the older `r4m-finder-dropzone` wrapper.
    expect(finder).toContain('className="drop"');
    expect(finder).toContain('r4m-finder-drop-icon');
  });

  it('wires the live photo-analysis scan and disables page motion for reduced-motion users', () => {
    expect(finder).toContain('isAnalyzing && <div className="scan" aria-hidden="true"');
    expect(reportingOverrides).toContain('r4m-report-found-scan 2.4s ease-in-out infinite');
    expect(reportingOverrides).toContain('@media(prefers-reduced-motion:reduce)');
    expect(reportingOverrides).toContain('@media(prefers-reduced-motion:reduce)');
  });

  it('retains the existing Finder submission endpoint and customer-authenticated lost-report flow', () => {
    expect(finder).toContain('/api/items/report');
    expect(app).toContain('ReportLostView');
    expect(app).toContain('reportLostSignInPath()');
    expect(read('src/components/ReportLostView.tsx')).toContain('Back to found items');
    expect(read('scripts/audit-browser.mjs')).toContain('report-found-1440');
    expect(read('scripts/audit-browser.mjs')).toContain('finder-tracking-390');
    expect(read('scripts/audit-responsive.mjs')).toContain("path: '/found/track'");
  });
});
