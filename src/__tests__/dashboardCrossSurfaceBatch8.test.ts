import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { ADMIN_SECTION_IDS, ADMIN_NAV_GROUPS } from '../components/admin/shell/adminNavRegistry';

const root = path.resolve(__dirname, '../..');
const read = (relative: string) => fs.readFileSync(path.join(root, relative), 'utf8');
const customer = read('src/components/CustomerDashboard.tsx');
const lostReports = read('src/components/customer/LostReportsSection.tsx');
const matches = read('src/components/customer/PossibleMatches.tsx');
const agentView = read('src/components/AgentView.tsx');
const agentRoutes = read('src/routes/agentOps.ts');
const agentPayoutRoutes = read('src/routes/agentPayoutSettings.ts');
const adminView = read('src/components/AdminView.tsx');
const freshness = read('src/components/admin/shared/AdminSnapshotFreshness.tsx');

describe('Combined dashboard Batch 8 — Claimant lifecycle and discovery', () => {
  it('orders active and historical claims newest first without changing server state', () => {
    const normalizedCustomer = customer.replace(/\\s+/g, ' ');
    expect(normalizedCustomer).toMatch(/const activeClaims = .*?\\.filter\\(\\(c: any\\) => c\\.is_active\\)\\.sort\\(newestFirst\\)/);
    expect(normalizedCustomer).toMatch(/const historyClaims = .*?\\.filter\\(\\(c: any\\) => !c\\.is_active\\)\\.sort\\(newestFirst\\)/);
    expect(customer).toContain('{disp.description}');
    expect(customer).not.toMatch(/fetch\(['"]\/api\/customer\/claims\/history/);
  });

  it('shows the reporter-entered item name and an explicit unclassified category state', () => {
    expect(lostReports).toContain("const itemHeading = report.item_name?.trim() || 'Lost item'");
    expect(lostReports).toContain('<Badge variant={report.category_id ? \'neutral\' : \'warning\'}>{category}</Badge>');
    expect(matches).toContain("if (!categoryId) return 'Awaiting classification'");
  });

  it('makes the unsearched state visible before the possible-match panel is expanded', () => {
    expect(lostReports).toContain("matchesState.status === 'idle'");
    expect(lostReports).toContain("label: 'Not checked yet'");
    expect(lostReports).toContain('aria-expanded={expanded}');
  });

  it('shows a last-updated date only when it differs from the report date', () => {
    expect(lostReports).toContain('const updatedDate = formatDate(report.updated_at)');
    expect(lostReports).toContain('updatedDate && updatedDate !== reportedDate');
    expect(lostReports).toContain("{'Last updated'} {updatedDate}");
  });
});

describe('Combined dashboard Batch 8 — Agent handover evidence usability', () => {
  it('keeps the evidence photo optional and its controls visible without hover', () => {
    expect(agentView).toContain('Photo of claimant with the item (optional — recommended for dispute protection)');
    expect(agentView).toContain('alt="Handover evidence preview"');
    expect(agentView).toContain("{'Retake photo'}");
    expect(agentView).toContain("{'Choose another'}");
    expect(agentView).toContain("{'Remove photo'}");
    expect(agentView).toContain('Photo attached. It will be included with the handover confirmation.');
    expect(agentView).not.toContain('group-hover:opacity-100');
  });

  it('does not invent work-history or support screens without an authorized API contract', () => {
    expect(agentRoutes).toContain("app.get('/api/agents/queue'");
    expect(agentRoutes).toContain("app.post('/api/agents/confirm-handover'");
    expect(agentRoutes).not.toMatch(/\/api\/agents\/(?:support|history)/);
    expect(agentPayoutRoutes).not.toMatch(/\/api\/agents\/(?:support|history)/);
  });
});

describe('Combined dashboard Batch 8 — Admin 16-section operations centre', () => {
  it('keeps all 16 registered sections and renders a guarded surface for each', () => {
    expect(ADMIN_SECTION_IDS).toHaveLength(16);
    expect(ADMIN_NAV_GROUPS.map((group) => group.label)).toEqual([
      'Overview',
      'Finance & Payments',
      'Recovery Operations',
      'Platform Settings',
      'Security & Access',
    ]);
    for (const id of ADMIN_SECTION_IDS) {
      expect(adminView).toContain("activeTab === '" + id + "'");
    }
  });

  it('shows successful-read and stale-refresh context on dashboard-snapshot sections', () => {
    for (const section of ['Agents Hub', 'Found Items', 'Ledger', 'Manual Review']) {
      expect(adminView).toContain('<AdminSnapshotFreshness section="' + section + '"');
    }
    expect(adminView).toContain('loadedAt={dashboardLoadedAt}');
    expect(adminView).toContain('loading={dashboardLoading}');
    expect(adminView).toContain('stale={dashboardStale}');
    expect(freshness).toContain('Last successful read:');
    expect(freshness).toContain('The latest refresh failed.');
    expect(freshness).toContain('No successful dashboard read is available yet.');
  });

  it('does not describe an independently loaded section as refreshed by the dashboard snapshot', () => {
    expect(freshness.replace(/\\s+/g, ' ')).toContain('It never claims to refresh independently loaded section panels');
    expect(adminView).toContain('<ClaimsAdministration');
    expect(adminView).toContain('<LostReportsAdministration token={token} />');
    expect(adminView).toContain('<AuditLogPanel token={token} />');
    expect(adminView).toContain('<NotificationOutboxPanel token={token} />');
    expect(adminView).toContain('<AdminWebhookDeliveriesPanel token={token} />');
    expect(adminView).toContain('<StrandedItemsQueueSection token={token} />');
  });
});
