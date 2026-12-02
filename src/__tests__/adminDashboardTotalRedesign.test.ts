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
    expect(ADMIN_SECTION_IDS).toHaveLength(16);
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
    expect(adminView).toContain('handleToggleSocialPause');
    expect(adminView).toContain('handleTogglePause');
    expect(adminView).toContain('socialPublishingPaused');
  });

  it('keeps the existing sign-out and global refresh wiring', () => {
    expect(adminView).toContain('onClick={() => setToken(null)}');
    expect(adminView).toContain('onRefresh={fetchDashboardData}');
    expect(adminView).toContain('readAdminSessionIdentity');
  });
});
