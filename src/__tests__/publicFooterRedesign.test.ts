import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '../..');
const footer = fs.readFileSync(path.join(root, 'src/components/PublicFooter.tsx'), 'utf8');
const app = fs.readFileSync(path.join(root, 'src/App.tsx'), 'utf8');

describe('premium public footer redesign', () => {
  it('establishes a distinct brand-led hierarchy and responsive information grid', () => {
    // GROUP A — this now asserts artboard markup: the footer is the approved
    // Main artboard's `<footer class="foot">` (brand column + PLATFORM /
    // POLICIES / ACCOUNT), not the earlier Tailwind grid. The hierarchy the
    // original assertion protected — a brand-led first column beside an
    // information grid that reflows — is the same hierarchy, drawn with the
    // artboard's own structure and copy.
    expect(footer).toContain('className="foot"');
    expect(footer).toContain('background: \'#0B3B26\'');
    expect(footer).toContain('Return4me helps people in Kenya report lost items, browse found items and coordinate verified handovers through approved agents. Recovery is not guaranteed.');
    // GROUP A — the operator disclosure moved into the artboard's single small-print
    // row (the drawing has one line there), so the sentence is now the operator's
    // legal name beside the mailboxes. The disclosure itself is still asserted.
    expect(footer).toContain('Elligrace Technologies Ltd');
    expect(footer).toContain('support@return4me.co.ke');
    expect(footer).toContain('privacy@return4me.co.ke');
    expect(footer).toContain('display: \'flex\', flexWrap: \'wrap\', gap: \'48px\', justifyContent: \'space-between\'');
    expect(footer).toContain("display: 'flex', gap: '64px', flexWrap: 'wrap'");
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

  it('uses artboard brand colours, accessible controls and no emoji decoration', () => {
    // GROUP A — this now asserts artboard markup: the footer is a dark brand
    // surface in both appearances (the artboard's fixed `#0B3B26` panel and
    // `#CFE3D6`/`#BFD6C7` type), so the semantic appearance tokens the earlier
    // footer used are replaced by the artboard's own palette. What is asserted
    // is unchanged in kind: a brand-led palette, real buttons, no emoji.
    expect(footer).toContain('background: \'#0B3B26\'');
    expect(footer).toContain('color: \'#BFD6C7\'');
    expect(footer).toContain('color: \'#A9C4B3\'');
    expect(footer).toContain('color: \'#F5A25C\'');
    expect(footer).toContain('type="button"');
    expect(footer).not.toMatch(/[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/u);
    // The artboard's brand palette is declared for the footer's links in the
    // app-owned component layer, and every destination stays a real control.
    const components = fs.readFileSync(path.join(root, 'src/styles/r4m-ui/components.css'), 'utf8');
    expect(components).toContain('.r4m-ui .foot a,.r4m-ui .foot button{color:#CFE3D6}');
  });

  it('keeps the footer outside authenticated dashboard chrome', () => {
    const dashboardBranch = app.slice(app.indexOf('if (dashboardSurface)'), app.indexOf('// Authenticated surfaces get their own shell'));
    expect(dashboardBranch).not.toContain('<PublicFooter');
  });
});
