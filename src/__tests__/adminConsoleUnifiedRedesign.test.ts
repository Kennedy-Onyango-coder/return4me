import { describe, expect, it } from 'vitest';
import fs from 'fs';
import path from 'path';

const root = path.resolve(import.meta.dirname, '..', '..');
const read = (file: string) => fs.readFileSync(path.join(root, file), 'utf8');
const adminView = read('src/components/AdminView.tsx');
const topBar = read('src/components/admin/shell/AdminTopBar.tsx');
const registry = read('src/components/admin/shell/adminNavRegistry.ts');

describe('Admin Console unified visual hierarchy', () => {
  it('uses the existing Return4me wordmark in the authenticated console chrome', () => {
    expect(topBar).toContain('src="/assets/logo_wordmark_transparent.png"');
    expect(topBar).toContain('alt="Return4me"');
    expect(topBar).toContain('ADMIN');
  });

  it('keeps one global dashboard refresh action instead of duplicating it in the title band', () => {
    expect(adminView).toContain('<AdminTopBar');
    expect(adminView).not.toContain('Refresh Audit Data');
    expect(adminView).not.toContain('title="Refresh Audit Data"');
  });

  it('presents financial summary and recent ledger activity as a responsive wide-screen composition', () => {
    expect(adminView).toContain('2xl:grid-cols-[minmax(0,1.5fr)_minmax(320px,1fr)]');
    expect(adminView).toContain('<OverviewMoneyZone');
    expect(adminView).toContain('<OverviewActivityZone');
  });

  it('does not duplicate the dedicated audit timeline on Overview', () => {
    const overviewStart = adminView.indexOf("{activeTab === 'stats' && (");
    const overviewEnd = adminView.indexOf("{activeTab === 'agents' && (", overviewStart);
    expect(overviewStart).toBeGreaterThan(-1);
    expect(overviewEnd).toBeGreaterThan(overviewStart);
    const overview = adminView.slice(overviewStart, overviewEnd);
    expect(overview).not.toContain('dashboardData.auditLogs.map');
    expect(overview).not.toContain('Real-time Platform Audit Logs');
  });

  it('uses clearer finance, operations, settings and security group names', () => {
    expect(registry).toContain("label: 'Finance & Payments'");
    expect(registry).toContain("label: 'Recovery Operations'");
    expect(registry).toContain("label: 'Platform Settings'");
    expect(registry).toContain("label: 'Security & Access'");
  });

  it('keeps 2FA and administrator provisioning inside the Security & Access section', () => {
    const securityStart = adminView.indexOf("{activeTab === 'security' && (");
    const securityEnd = adminView.indexOf('{/* Custom Confirmation Modal */}', securityStart);
    expect(securityStart).toBeGreaterThan(-1);
    expect(securityEnd).toBeGreaterThan(securityStart);
    const security = adminView.slice(securityStart, securityEnd);
    expect(security).toContain('Two-factor authentication (2FA)');
    expect(security).toContain('<AdministratorManagementPanel token={token} />');
  });
});
