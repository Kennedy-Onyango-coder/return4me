import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(__dirname, '../..');
const read = (file: string) => fs.readFileSync(path.join(root, file), 'utf8');

describe('Return4me exported mockup fidelity layer', () => {
  const css = read('src/mockup-fidelity.css');
// GROUP B — the artboard's own page CSS (the `.fact`, `.thumb` and `.tl` rules the
// Item detail port renders against) lives in the r4m-ui page layer, not in the
// legacy fidelity file.
const itemCss = read('src/styles/r4m-ui/pages/item.css');
  const app = read('src/App.tsx');
  const navbar = read('src/components/Navbar.tsx');
  const home = read('src/components/HomeView.tsx');
  const homeSections = read('src/components/HomeMockupSections.tsx');
  const marketplace = read('src/components/HomeMarketplace.tsx');
  const item = read('src/components/PublicItemView.tsx');
  const report = read('src/components/ReportLostView.tsx');
  const browse = read('src/components/OwnerView.tsx');
  const finder = read('src/components/FinderView.tsx');
  const lostWizard = read('src/components/customer/LostReportWizard.tsx');
  const account = read('src/components/CustomerAccountView.tsx');
  const dashboard = read('src/components/CustomerDashboard.tsx');
  const footer = read('src/components/PublicFooter.tsx');

  it('loads a scoped palette matching the supplied artboards', () => {
    expect(read('src/main.tsx')).toContain("import './mockup-fidelity.css'");
    expect(app).toContain('r4m-mockup-app');
    expect(css).toContain('--appearance-background: #F7F4EC');
    expect(css).toContain('--appearance-primary: #0B3B26');
    expect(css).toContain('--appearance-accent: #EA7A1C');
    expect(css).toContain('Bricolage Grotesque');
    expect(css).toContain('Plus Jakarta Sans');
    expect(css).toContain('JetBrains Mono');
  });

  it('applies the artboard shell, header and hero without replacing app navigation', () => {
    // GROUP A — this now asserts artboard markup: the header is the approved
    // Main artboard's `<header class="nav"><div class="wrap navin">` with its
    // `.links` strip and `.acts` tray, and the hero is the artboard's own
    // `.wrap` panel. The app's navigation logic (state-driven destinations, the
    // hero search) is asserted beside it so the port cannot have replaced it.
    expect(navbar).toContain('<header className="nav">');
    expect(navbar).toContain('<div className="wrap navin">');
    expect(navbar).toContain('className="links"');
    expect(navbar).toContain('className="acts"');
    expect(navbar).toContain('handleNavClick');
    expect(home).toContain('className="heroimg"');
    expect(home).toContain('className="search rv d3"');
    expect(home).toContain('heroSearchQuery');
    expect(home).toContain('r4m-home-page');
  });

  it('styles the existing browse and item-detail surfaces while preserving public item links', () => {
    // GROUP B — the browse page is now the Browse artboard's own full-bleed
    // `.wrap` layout inside `R4mPage page="browse"`, so the legacy
    // `r4m-public-browse-page` padding box (whose 1216px cap fought the
    // artboard's 1280px wrap) is gone from App. The page identity is kept by the
    // artboard root instead, and every public item link and claim gate is
    // unchanged.
    expect(app).toContain('<div className="w-full">');
    expect(browse).toContain('r4m-browse-page');
    expect(marketplace).toContain('r4m-public-marketplace');
    expect(item).toContain('r4m-public-item-page');
    expect(item).toContain('/api/items/');
    expect(item).toContain('handleClaimClick');
    expect(item).toContain('Photo hidden for privacy');
  });

  it('styles existing reporting, customer auth/workspace and footer surfaces only', () => {
    // GROUP A — the footer is now the artboard's `<footer class="foot">`; every
    // other surface here belongs to a group that has not been ported yet, so its
    // markers are asserted unchanged.
    expect(app).toContain('r4m-public-report-shell');
    expect(app).toContain('r4m-public-finder-page');
    expect(report).toContain('r4m-public-report-page');
    expect(account).toContain('r4m-public-auth-page');
    expect(dashboard).toContain('r4m-public-account-page');
    expect(footer).toContain('<footer className="foot"');
  });

  it('styles the Agent Portal workspace to the supplied operations artboard without changing queue behavior', () => {
    const agentHub = read('src/components/agent/AgentHub.tsx');
    expect(agentHub).toContain('r4m-agent-workspace');
    expect(agentHub).toContain('r4m-agent-nav');
    expect(agentHub).toContain('r4m-agent-summary');
    expect(agentHub).toContain('agent-work-queue');
    expect(agentHub).toContain('agent-handovers');
    expect(agentHub).toContain('agent-earnings');
    expect(css).toContain('.r4m-agent-workspace');
    expect(css).toContain('.r4m-agent-summary');
    expect(css).toContain('prefers-reduced-motion: reduce');
  });

  it('styles the Admin Console artboard while preserving the complete section registry and existing shell controls', () => {
    const admin = read('src/components/AdminView.tsx');
    const navRegistry = read('src/components/admin/shell/adminNavRegistry.ts');
    expect(admin).toContain('r4m-admin-workspace');
    expect(admin).toContain('AdminSidebar');
    expect(admin).toContain('AdminTopBar');
    expect(admin).toContain('ADMIN_NAV_GROUPS');
    expect(navRegistry).toContain('ADMIN_SECTION_IDS');
    expect(css).toContain('.r4m-admin-workspace .r4m-admin-sidebar');
    expect(css).toContain('.r4m-admin-overview-command');
    expect(css).toContain('.r4m-admin-overview-attention');
    expect(css).toContain('prefers-reduced-motion: reduce');
    expect(navRegistry).toContain("id: 'payouts'");
    expect(navRegistry).toContain("label: 'Payment Webhooks'");
    expect(navRegistry).toContain("id: 'webhook_deliveries'");
  });

  it('keeps the mockup motion treatment subordinate to reduced-motion preferences', () => {
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    expect(css).toContain('transition-duration: .01ms');
  });
  it('reproduces the full-page Home artboard sequence and keeps the item preview privacy-safe', () => {
    // GROUP A — this now asserts artboard markup: the sequence markers are the
    // artboard's own classes (`.step`, `.icard`, `.zoom`, the privacy panel)
    // instead of the retired mockup-fidelity Home blocks, and one heading is the
    // drawing's straight-apostrophe copy.
    const homeSections = read('src/components/HomeMockupSections.tsx');
    const homeMarketplace = read('src/components/HomeMarketplace.tsx');
    const baseCss = read('src/styles/r4m-ui/base.css');
    const homeCss = read('src/styles/r4m-ui/pages/home.css');
    expect(home).toContain('HomeMockupSections');
    expect(home).toContain('r4m-home-page');
    expect(homeSections).toContain('Three people. One safe handover.');
    expect(marketplace).toContain('Waiting for their owners');
    expect(homeSections).toContain("Your documents stay private, even while they're listed.");
    expect(homeSections).toContain('Handovers happen at verified partner points.');
    expect(homeSections).toContain('Report, search and track from your pocket.');
    expect(homeSections).toContain('Found something?');
    expect(homeSections).toContain('Lost something?');
    expect(homeMarketplace).toContain('homepagePreview');
    expect(homeMarketplace).toContain('isSensitive');
    expect(homeMarketplace).toContain('Photo hidden for privacy');
    expect(homeCss).toContain('.r4m-ui[data-r4m-page="home"] .step{');
    expect(homeCss).toContain('.r4m-ui[data-r4m-page="home"] .icard{');
    expect(baseCss).toContain('.r4m-ui .media{');
    expect(homeCss).toContain('.r4m-ui[data-r4m-page="home"] .zoom img{');
    expect(homeSections).toContain('aria-labelledby="home-privacy-heading"');
    expect(homeSections).toContain('aria-label="Choose your journey"');
  });

  it('aligns the Home hero to its artboard and leaves the other groups on their own artboards', () => {
    // GROUP A — the Home-specific markers are the artboard's (`.heroimg`,
    // `.scrim`, the two `.bob` examples, the honest recovery line).
    // GROUP B — Browse and Item detail are now ported too, so their markers are
    // their own artboards' (`.journey` cards, `.chipb` quick filters, `.icard`
    // result cards; the `.fact` tile grid, the photo strip and the claim panel).
    // The Report and Finder markers still belong to groups that have not been
    // ported yet and are asserted unchanged.
    const homeCss = read('src/styles/r4m-ui/pages/home.css');
    expect(home).toContain('className="heroimg"');
    expect(home).toContain('className="bob"');
    expect(home).toContain('className="bob2"');
    expect(home).toContain('Recovery is not guaranteed. Results are masked to protect privacy.');
    expect(homeCss).toContain('.r4m-ui[data-r4m-page="home"] .heroimg{');
    expect(homeCss).toContain('.r4m-ui[data-r4m-page="home"] .bob{');
    expect(browse).toContain('className="journey"');
    expect(browse).toContain("className={chip.key === activeChip ? 'chipb on' : 'chipb'}");
    expect(browse).toContain("className=\"icard lift rv\"");
    expect(browse).toContain('className="fld"');
    expect(item).toContain('className="fact"');
    expect(item).toContain('className="thumb ph on"');
    expect(item).toContain('r4m-item-claim-panel');
    expect(itemCss).toContain('.r4m-ui[data-r4m-page="item"] .fact{');
    expect(css).toContain('.r4m-item-claim-panel');
    expect(report).toContain('r4m-lost-report-layout');
    expect(report).toContain('r4m-lost-report-aside');
    expect(report).toContain('r4m-lost-report-card-shell');
    expect(lostWizard).toContain('r4m-lost-report-wizard');
    expect(finder).toContain('r4m-finder-layout');
    expect(finder).toContain('r4m-finder-eyebrow');
    expect(finder).toContain('r4m-finder-form');
    expect(css).toContain('.r4m-lost-report-layout');
    expect(css).toContain('.r4m-finder-form');
  });

});
