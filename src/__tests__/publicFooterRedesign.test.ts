import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '../..');
const footer = fs.readFileSync(path.join(root, 'src/components/PublicFooter.tsx'), 'utf8');
const app = fs.readFileSync(path.join(root, 'src/App.tsx'), 'utf8');

describe('premium public footer redesign', () => {
  it('establishes a distinct brand-led hierarchy and responsive information grid', () => {
    expect(footer).toContain('Lost &amp; found coordination');
    expect(footer).toContain('A more considered way to bring lost and found together.');
    expect(footer).toContain('Return4me is operated by Elligrace Technologies Limited.');
    expect(footer).toContain('lg:grid-cols-[minmax(0,1.2fr)_minmax(0,2fr)]');
    expect(footer).toContain('sm:grid-cols-3');
  });

  it('uses the exact official Return4me wordmark asset instead of a text approximation', () => {
    expect(footer).toContain('src="/assets/logo_wordmark_transparent.png"');
    expect(footer).toContain('alt="Return4me"');
    expect(footer).not.toContain('Return<span');
  });

  it('keeps the public navigation useful without exposing the internal agent portal', () => {
    for (const view of ["onNavigate('owner')", "onNavigate('finder')", "onNavigate('becomeAgent')", "onNavigate('help')"]) {
      expect(footer).toContain(view);
    }
    expect(footer).not.toContain("onNavigate('agent')");
    expect(footer).toContain('aria-label="Explore Return4me"');
    expect(footer).toContain('aria-label="Information and policies"');
  });

  it('preserves privacy, support, legal and fee-schedule destinations', () => {
    for (const address of ['support@return4me.co.ke', 'privacy@return4me.co.ke']) {
      expect(footer).toContain(address);
    }
    for (const callback of ['onPrivacy', 'onTerms', 'onFeeSchedule']) {
      expect(footer).toContain(callback);
    }
    expect(app).toContain("document.getElementById('fee-schedule')");
    expect(app).toContain("setTermsAnchor('fee-schedule')");
  });

  it('uses semantic theme tokens, accessible controls and no emoji decoration', () => {
    expect(footer).toContain('bg-[var(--appearance-surface-muted)]');
    expect(footer).toContain('text-[var(--appearance-text-primary)]');
    expect(footer).toContain('text-[var(--appearance-text-muted)]');
    expect(footer).toContain('text-[var(--appearance-primary)]');
    expect(footer).toContain('min-h-11');
    expect(footer).toContain('type="button"');
    expect(footer).not.toMatch(/[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/u);
  });

  it('keeps the footer outside authenticated dashboard chrome', () => {
    const dashboardBranch = app.slice(app.indexOf('if (dashboardSurface)'), app.indexOf('// Authenticated surfaces get their own shell'));
    expect(dashboardBranch).not.toContain('<PublicFooter');
  });
});
