import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '../..');
const footer = fs.readFileSync(path.join(root, 'src/components/r4m/PublicFooter.tsx'), 'utf8');
const footerCss = fs.readFileSync(path.join(root, 'src/styles/r4m-ui/components.css'), 'utf8');
const app = fs.readFileSync(path.join(root, 'src/App.tsx'), 'utf8');

describe('R4M artboard public footer', () => {
  it('uses the approved four-column hierarchy and recovery disclaimer', () => {
    expect(footer).toContain('Return4me helps people in Kenya');
    expect(footer).toContain('Recovery is not guaranteed.');
    expect(footer).toContain('aria-label="Platform"');
    expect(footer).toContain('aria-label="Policies"');
    expect(footer).toContain('aria-label="Account and support"');
    expect(footer).toContain('r4m-footer-grid');
    expect(footer).toContain('Payments and rewards via M-Pesa');
  });

  it('uses the official wordmark in the white logo tile', () => {
    expect(footer).toContain('src="/assets/logo_wordmark_transparent.png"');
    expect(footer).toContain('alt="Return4me"');
    expect(footer).toContain('r4m-footer-logo');
  });

  it('preserves the real public journeys and account destinations', () => {
    for (const action of ["onNavigate('owner')", "onNavigate('finder')", "onNavigate('becomeAgent')", "onNavigate('help')", "onNavigate('signin')", "onNavigate('agent')", 'onReportLost', 'onOpenAccount']) {
      expect(footer).toContain(action);
    }
  });

  it('preserves legal, privacy, support and fee-schedule destinations', () => {
    for (const value of ['support@return4me.co.ke', 'privacy@return4me.co.ke', '/legal/index.html#terms', '/legal/index.html#privacy', '/legal/index.html#claims', '/legal/index.html#fees', '/legal/index.html#complaints', '/privacy', 'onPrivacy', 'onTerms', 'onFeeSchedule']) {
      expect(footer).toContain(value);
    }
    expect(app).toContain("document.getElementById('fee-schedule')");
    expect(app).toContain("setTermsAnchor('fee-schedule')");
  });

  it('keeps footer link targets accessible with high-contrast focus treatment', () => {
    expect(footer).toContain('type="button"');
    expect(footer).toContain('className="r4m-footer-link"');
    expect(footerCss).toContain('min-height:44px');
    expect(footerCss).toContain('focus-visible{outline:2px solid #F5A25C');
    expect(footer).not.toMatch(/[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/u);
  });

  it('keeps the footer outside authenticated dashboard chrome', () => {
    const dashboardBranch = app.slice(app.indexOf('if (dashboardSurface)'), app.indexOf('// Authenticated surfaces get their own shell'));
    expect(dashboardBranch).not.toContain('<PublicFooter');
  });
});
