import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');

describe('R5 Admin Console artboard composition', () => {
  const app = read('src/App.tsx');
  const shell = read('src/components/dashboard/DashboardShell.tsx');
  const css = read('src/styles/r4m-ui/r5-admin-console-overrides.css');
  const adminCss = read('src/styles/r4m-ui/pages/admin.css');
  const registry = read('src/components/admin/shell/adminNavRegistry.ts');
  const view = read('src/components/AdminView.tsx');

  it('mounts the complete existing AdminView inside its dedicated artboard root', () => {
    expect(app).toContain('<R4mPage page="admin" className="r4m-admin-console-page">');
    expect(app).toContain('<AdminView token={adminToken} setToken={handleSetAdminToken} onCategoriesChanged={fetchCategories} onSessionExpired={() => setAdminSessionExpired(true)} />');
    expect(view).toContain('className={`r4m-admin-workspace w-full fade-in ${!token ? "r4m-ui" : ""}`}');
    expect(view).toContain('data-r4m-page={!token ? "staff-auth" : undefined}');
  });

  it('animates the complete authenticated Admin shell and respects reduced motion', () => {
    expect(shell).toContain("surface === 'admin' ? 'r4m-admin-full-shell' : ''");
    expect(css).toContain('.r4m-admin-full-shell');
    expect(css).toContain('animation: r4m-admin-rise .6s');
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    expect(css).toContain('animation: none !important');
  });

  it('keeps the admin artboard stylesheet exact and adds only a separate composition layer', () => {
    expect(adminCss).toContain('.r4m-ui[data-r4m-page="admin"] .wrap');
    expect(css).toContain('.r4m-admin-console-page :focus-visible');
    expect(css).toContain('outline-offset: 2px');
    expect(css).toContain('@media (max-width: 760px)');
  });

  it('retains every registered admin destination and the existing operational surfaces', () => {
    for (const id of [
      'stats', 'social', 'agents', 'found_items', 'stranded_items', 'disputes',
      'claims', 'lost_reports', 'ledger', 'review', 'categories', 'strikes',
      'payouts', 'audit', 'notifications', 'webhook_deliveries', 'security',
    ]) expect(registry).toContain(`id: '${id}'`);
    for (const surface of [
      'ClaimsAdministration', 'LostReportsAdministration',
      'AuditLogPanel', 'AdministratorManagementPanel', 'SettlementReadinessChecklist',
      'SettlementPayoutConfirmation', 'SettlementApproveAndPayConfirmation',
    ]) expect(view).toContain(surface);
    // STEP 7 (GROUP H - item 5) moved the per-hub verdict table behind the drawn
    // board container (`PayoutIntegrityWorkspace`), the same way the Overview's cards
    // moved behind their zones. The console still mounts the surface; the table is
    // one file further in, and is asserted there so it cannot quietly disappear.
    expect(view).toContain('PayoutIntegrityWorkspace');
    expect(read('src/components/admin/payouts/PayoutIntegrityWorkspace.tsx')).toContain(
      'PayoutIntegrityHubsTable',
    );
  });

  it('preserves server-owned assignment, payout, pause, audit and 2FA safeguards', () => {
    expect(view).toContain('validateAdminAssignmentReason');
    expect(view).toContain('settlementApproveAndPayActionKey');
    expect(view).toContain('SOCIAL_PUBLISHING_PAUSE_ACTION_KEY');
    expect(view).toContain('AdministratorManagementPanel');
    expect(view).toContain('AuditLogPanel');
    expect(view).toContain('QRCodeSVG');
  });
});
