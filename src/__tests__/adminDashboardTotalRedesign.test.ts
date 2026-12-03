import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { ADMIN_SECTION_IDS } from '../components/admin/shell/adminNavRegistry';

const root = path.resolve(import.meta.dirname, '..', '..');
const adminView = fs.readFileSync(path.join(root, 'src/components/AdminView.tsx'), 'utf8');
const css = fs.readFileSync(path.join(root, 'src/index.css'), 'utf8');
const drawer = fs.readFileSync(path.join(root, 'src/components/admin/shell/MobileDrawer.tsx'), 'utf8');

describe('Admin dashboard total redesign contracts', () => {
  it('gives every wired destination its own redesigned page surface', () => {
    expect(ADMIN_SECTION_IDS).toHaveLength(17);
    for (const id of ADMIN_SECTION_IDS) {
      expect(adminView, `missing page surface for ${id}`).toContain(`r4m-admin-page--${id}`);
      expect(adminView, `missing renderer for ${id}`).toContain(`activeTab === '${id}' &&`);
    }
  });

  it('uses the new forest-green operational workspace shell', () => {
    expect(adminView).toContain('r4m-admin-console');
    expect(adminView).toContain('r4m-admin-layout');
    expect(adminView).toContain('r4m-admin-content-column');
    expect(adminView).toContain('r4m-admin-page-heading');
    expect(css).toContain('.r4m-admin-sidebar {');
    expect(css).toContain('linear-gradient(165deg, var(--r4m-admin-forest)');
    expect(css).toContain('.r4m-admin-topbar {');
  });

  it('styles the mobile drawer without replacing its existing accessible behaviour', () => {
    expect(drawer).toContain('r4m-admin-mobile-drawer');
    expect(drawer).toContain('trapModalFocus');
    expect(drawer).toContain('aria-modal="true"');
    expect(drawer).toContain('onSelect(item.id)');
    expect(css).toContain('.r4m-admin-mobile-drawer nav button[aria-current=\'page\']');
  });

  it('keeps the global social-publishing stop and platform pause controls in the shell', () => {
    expect(adminView).toContain('r4m-admin-emergency-control--social');
    expect(adminView).toContain("activeTab === 'social'");
    expect(adminView).toContain("setActiveTab('social')");
    expect(adminView).toContain('handleToggleSocialPause');
    expect(adminView).toContain('handleTogglePause');
    expect(adminView).toContain('socialPublishingPaused');
  });

  it('keeps the existing sign-out and global refresh wiring', () => {
    expect(adminView).toContain('onClick={() => setToken(null)}');
    expect(adminView).toContain('onRefresh={fetchDashboardData}');
    expect(adminView).toContain('readAdminSessionIdentity');
  });

  it('keeps the settlement refusal shortcut attached to a real row target', () => {
    expect(adminView).toContain('href={`#settlement-row-${settlementRefusalBanner.claimId}`}');
    expect(adminView).toContain('id={`settlement-row-${ps.claimId}`}');
  });

  it('renders agent map links only after validating both coordinates', () => {
    expect(adminView).toContain('const hasCoordinates = hasUsableCoordinates(agent.latitude, agent.longitude);');
    expect(adminView).toContain('{hasCoordinates ? (');
    expect(adminView).not.toContain('{agent.latitude && agent.longitude ? (');
    expect(adminView).toContain('rel="noopener noreferrer"');
  });

  it('makes the verified-category governance restriction visible without adding an unsafe action', () => {
    expect(adminView).toContain('role="note" aria-label="Verified category correction restriction"');
    expect(adminView).toContain('A correction requires Owner authorization and repricing');
    expect(adminView).toContain('dedicated correction screen is not yet available');
    expect(adminView).toContain('disabled={adminCategoriesLoading || Boolean(selectedReviewItem.verified_category_id)}');
  });

  it('uses the existing Return4me wordmark without recolouring the brand asset', () => {
    expect(drawer).toContain('src="/assets/logo_wordmark_transparent.png"');
    expect(drawer).toContain('alt="Return4me"');
    expect(css).toContain('.r4m-admin-mobile-drawer > div:first-child img { filter: none; }');
  });

  it('keeps Overview financial metrics balanced and readable at phone and desktop widths', () => {
    const moneyZone = fs.readFileSync(path.join(root, 'src/components/admin/dashboard/OverviewMoneyZone.tsx'), 'utf8');
    expect(moneyZone).toContain('r4m-admin-overview-metric-grid grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3');
    expect(moneyZone).toContain('r4m-admin-finance-metric-card');
    expect(moneyZone).toContain('r4m-admin-money-flight-grid grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3');
    expect(moneyZone).toContain('aria-labelledby="admin-overview-financial-position-title"');
    expect(moneyZone).toContain('aria-labelledby="admin-overview-money-in-flight-title"');
    expect(css).toContain('.r4m-admin-overview-metric-grid > *');
    expect(css).toContain('.r4m-admin-money-flight-panel');
  });

  it('uses a single explicit disclosure button for each Agent card', () => {
    expect(adminView).toContain('className="r4m-admin-agent-card__header p-4');
    expect(adminView).toContain('aria-expanded={isExpanded}');
    expect(adminView).toContain('className="r4m-admin-agent-card__details');
    expect(adminView).not.toContain('role="button"\n                            tabIndex={0}\n                            aria-expanded={isExpanded}');
    expect(css).toContain('.r4m-admin-agent-card__header');
  });
});
