import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(__dirname, '../..');
const read = (file: string) => fs.readFileSync(path.join(root, file), 'utf8');

describe('Return4me exported mockup fidelity layer', () => {
  const css = read('src/mockup-fidelity.css');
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

  it('applies the artboard shell, navbar and editorial hero without replacing app navigation', () => {
    expect(navbar).toContain('r4m-public-nav');
    expect(navbar).toContain('r4m-public-nav-inner');
    expect(home).toContain('r4m-public-hero');
    expect(home).toContain('r4m-public-hero-copy');
    expect(home).toContain('heroSearchQuery');
    expect(home).toContain('rotationStopped');
  });

  it('styles the existing browse and item-detail surfaces while preserving public item links', () => {
    expect(app).toContain('r4m-public-browse-page');
    expect(marketplace).toContain('r4m-public-marketplace');
    expect(item).toContain('r4m-public-item-page');
    expect(item).toContain('/api/items/');
    expect(item).toContain('handleClaimClick');
    expect(item).toContain('Photo hidden for privacy');
  });

  it('styles existing reporting, customer auth/workspace and footer surfaces only', () => {
    expect(app).toContain('r4m-public-report-shell');
    expect(app).toContain('r4m-public-finder-page');
    expect(report).toContain('r4m-public-report-page');
    expect(account).toContain('r4m-public-auth-page');
    expect(dashboard).toContain('r4m-public-account-page');
    expect(footer).toContain('r4m-public-footer');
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
  it('reproduces the full-page Home PNG section sequence and keeps the item preview privacy-safe', () => {
    const homeSections = read('src/components/HomeMockupSections.tsx');
    const homeMarketplace = read('src/components/HomeMarketplace.tsx');
    expect(home).toContain('HomeMockupSections');
    expect(home).toContain('r4m-home-page');
    expect(homeSections).toContain('Three people. One safe handover.');
    expect(marketplace).toContain('Waiting for their owners');
    expect(homeSections).toContain('Your documents stay private, even while they’re listed.');
    expect(homeSections).toContain('Handovers happen at verified partner points.');
    expect(homeSections).toContain('Report, search and track from your pocket.');
    expect(homeSections).toContain('Found something?');
    expect(homeSections).toContain('Lost something?');
    expect(homeMarketplace).toContain('homepagePreview');
    expect(homeMarketplace).toContain('isSensitive');
    expect(homeMarketplace).toContain('Photo hidden for privacy');
    expect(css).toContain('.r4m-home-step-grid');
    expect(css).toContain('.r4m-home-preview-grid');
    expect(css).toContain('.r4m-home-privacy');
    expect(css).toContain('.r4m-home-promos');
    expect(css).toContain('.r4m-home-journey-ctas');
  });

  it('aligns the Home hero, Browse, Item Detail and both reporting journeys to their full-page artboards', () => {
    expect(home).toContain('r4m-home-hero');
    expect(home).toContain('r4m-hero-new-item');
    expect(home).toContain('r4m-hero-private-item');
    expect(home).toContain('Recovery is not guaranteed. Results are masked to protect privacy.');
    expect(css).toContain('.r4m-home-hero');
    expect(css).toContain('.r4m-hero-floating');
    expect(browse).toContain('r4m-browse-layout');
    expect(browse).toContain('r4m-browse-eyebrow');
    expect(browse).toContain('r4m-browse-entry-grid');
    expect(browse).toContain('r4m-browse-results-grid');
    expect(item).toContain('r4m-item-detail-grid');
    expect(item).toContain('r4m-item-claim-panel');
    expect(item).toContain('r4m-item-claim-steps');
    expect(css).toContain('.r4m-item-detail-photo');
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
