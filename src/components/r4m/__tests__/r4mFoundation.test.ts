import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve(import.meta.dirname, '../../../..');
const read = (relative: string) => fs.readFileSync(path.join(root, relative), 'utf8');
// The first-pass page layers, then the six second-pass boards installed with the
// missing-boards handoff (NEW_SCREENS.md). Each design copy must stay byte-identical
// to its src copy and stay imported by src/index.css, exactly like the first ten.
const pageStyles = ['home', 'browse', 'item', 'report-lost', 'report-found', 'become-agent', 'auth', 'account', 'agent', 'admin', 'account-more', 'agent-states', 'finder-extra', 'staff-auth', 'support', 'emails'];
describe('R4M exact-design foundation', () => {
  it('copies the approved base and page stylesheets byte-for-byte', () => {
    const pairs: Array<[string, string]> = [['design/return4me-design-handoff/styles/r4m-ui.base.css', 'src/styles/r4m-ui/base.css'], ...pageStyles.map((page): [string, string] => ['design/return4me-design-handoff/styles/pages/' + page + '.css', 'src/styles/r4m-ui/pages/' + page + '.css'])];
    for (const [source, target] of pairs) expect(read(target), target).toBe(read(source));
  });
  it('keeps narrow sensitive-panel sizing outside copied artboard styles', () => {
    const index = read('src/index.css');
    const responsive = read('src/styles/r4m-ui/item-responsive-overrides.css');
    expect(index).toContain('@import "./styles/r4m-ui/item-responsive-overrides.css";');
    expect(responsive).toContain('@media (max-width:760px)');
    expect(responsive).toContain('.r4m-ui[data-r4m-page="item"] .sens{aspect-ratio:auto !important}');
  });
  it('keeps reporting success-state styling separate from copied artboard styles', () => {
    const index = read('src/index.css');
    const success = read('src/styles/r4m-ui/report-lost-success-overrides.css');
    expect(index).toContain('@import "./styles/r4m-ui/report-lost-success-overrides.css";');
    expect(success).toContain('.r4m-lost-report-success');
    expect(success).toContain('@media (max-width:760px)');
    expect(success).toContain('@media (prefers-reduced-motion:reduce)');
  });
  it('loads the R4M layer after Tailwind and keeps the existing font links', () => {
    const css = read('src/index.css');
    expect(css.indexOf('@import "./styles/r4m-ui/base.css";')).toBeGreaterThan(css.indexOf('@import "tailwindcss";'));
    for (const page of pageStyles) expect(css).toContain('./styles/r4m-ui/pages/' + page + '.css');
    const html = read('index.html');
    for (const family of ['Bricolage+Grotesque', 'Plus+Jakarta+Sans', 'JetBrains+Mono']) expect(html).toContain(family);
    expect(html).toContain('display=swap');
  });
  it('uses one route-keyed scoped root and the public shell adapters', () => {
    const app = read('src/App.tsx');
    expect(app).toContain('<R4mPage page="shell"');
    expect(app).not.toContain('<R4mPage key=');
    expect(read('src/components/r4m/R4mPage.tsx')).toContain('key={pageKey}');
    expect(app).toContain('<PublicNav');
    expect(app).toContain('<PublicFooter');
    expect(read('src/components/r4m/PublicNav.tsx')).toContain('return <Navbar {...props} />');
    expect(read('src/components/r4m/PublicFooter.tsx')).toContain('return <ExistingPublicFooter {...props} />');
  });
  it('connects the I Lost Something nav item to the real report-lost route', () => {
    const app = read('src/App.tsx');
    const navbar = read('src/components/Navbar.tsx');
    // GROUP A — this now asserts artboard markup: the destination is the
    // artboard's third `.links` entry and it still opens the real /report-lost
    // route through the app's existing handler.
    expect(navbar).toContain("label: 'I Lost Something'");
    expect(navbar).toContain('handleReportLostClick');
    expect(app).toContain("onReportLost={() => navigate(reportLostPath(), 'owner')}");
    expect(app).toContain("isReportLostView={route.kind === 'reportLost'}");
  });

  it('captures full-page Home and Browse evidence at desktop and mobile widths', () => {
    const browserAudit = read('scripts/audit-browser.mjs');
    for (const name of ['home-1440', 'home-390', 'browse-1440', 'browse-390', 'report-lost-1440', 'report-lost-390']) expect(browserAudit).toContain("captureFullPage('" + name + "')");
    const workflow = read('.github/workflows/ci.yml');
    expect(workflow).toContain('R4M_SCREENSHOT_DIR');
    expect(workflow).toContain('return4me-r0-screenshots/*.png');
  });

  it('keeps visible focus and reduced-motion behavior', () => {
    const css = read('src/styles/r4m-ui/components.css');
    expect(css).toContain(':focus-visible{outline:2px solid #145236;outline-offset:2px}');
    expect(read('src/styles/r4m-ui/base.css')).toContain('@media (prefers-reduced-motion:reduce)');
  });
  it('never renders a sensitive item photo', () => {
    const media = read('src/components/r4m/ItemMedia.tsx');
    expect(media).toContain('sensitive = true');
    expect(media).toContain('if (sensitive)');
    expect(media).toContain('Photo hidden for privacy');
    expect(media).toContain('className="doc"');
    expect(media.indexOf('if (sensitive)')).toBeLessThan(media.indexOf('src={photoUrl}'));
  });
});
