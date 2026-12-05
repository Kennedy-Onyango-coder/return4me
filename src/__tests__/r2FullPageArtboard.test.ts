import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');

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
    expect(finder).toContain('className="space-y-5 rv"');
    expect(finder).toContain('r4m-finder-success rv');
    expect(finder).toContain('className="r4m-artboard-stepper"');
    expect(lostWizard).toContain('className="r4m-artboard-stepper"');
    expect(lostWizard).toContain('className="space-y-5 rv"');
    expect(lostWizard).toContain('r4m-lost-category-grid');
    expect(finder).toContain('r4m-finder-dropzone');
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
