import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..', '..');
const read = (file: string) => fs.readFileSync(path.join(root, file), 'utf8');

describe('modern Admin Overview command centre', () => {
  const adminView = read('src/components/AdminView.tsx');
  const header = read('src/components/admin/dashboard/OverviewDashboardHeader.tsx');
  const attention = read('src/components/admin/dashboard/OverviewAttentionZone.tsx');
  const money = read('src/components/admin/dashboard/OverviewMoneyZone.tsx');
  const activity = read('src/components/admin/dashboard/OverviewActivityZone.tsx');

  it('mounts the command header within the real Overview and routes shortcuts to existing sections', () => {
    const start = adminView.indexOf("{activeTab === 'stats' && (");
    const end = adminView.indexOf("{activeTab === 'agents' && (", start);
    const overview = adminView.slice(start, end);
    expect(overview).toContain('<OverviewDashboardHeader onOpenSection={setActiveTab} />');
    expect(header).toContain("onOpenSection('agents')");
    expect(header).toContain("onOpenSection('claims')");
    expect(header).toContain("onOpenSection('ledger')");
    expect(header).toContain('aria-label="Overview shortcuts"');
  });

  it('keeps the operational queue figures authoritative and visibly actionable', () => {
    expect(attention).toContain('Needs attention');
    expect(attention).toContain("onOpenSection('agents')");
    expect(attention).toContain("onOpenSection('ledger')");
    expect(attention).toContain("onOpenSection('payouts')");
    expect(attention).toContain('formatMetricCount');
  });

  it('separates confirmed financial position from in-flight money', () => {
    expect(money).toContain('Financial position');
    expect(money).toContain('Money in flight');
    expect(money).toContain('Escrow Funds Held');
    expect(money).toContain('Claims in Escrow');
    expect(money).not.toContain('Available funds');
  });

  it('keeps recent activity bounded, horizontally accessible and explicitly captioned', () => {
    expect(activity).toContain("aria-label={'Latest ledger entries'}");
    expect(activity).toContain('tabIndex={0}');
    expect(activity).toContain('min-w-[620px]');
    expect(activity).toContain('The five most recent platform ledger entries');
    expect(activity).toContain('dashboardData.ledger.slice(0, 5)');
  });

  it('does not add a dashboard fetch or a financial mutation to the command header', () => {
    expect(header).not.toMatch(/fetch\s*\(|axios\.|\.post\(|\.patch\(|\.delete\(/);
    expect(header).not.toMatch(/setDashboard|dashboardData\.stats/);
  });
});
