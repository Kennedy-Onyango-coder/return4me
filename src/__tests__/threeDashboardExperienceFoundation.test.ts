import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '../..');
const read = (relative: string) => fs.readFileSync(path.join(root, relative), 'utf8');

describe('three-dashboard experience foundation', () => {
  const shell = read('src/components/dashboard/DashboardShell.tsx');
  const claimant = read('src/components/CustomerDashboard.tsx');
  const agent = read('src/components/agent/AgentHub.tsx');
  const agentView = read('src/components/AgentView.tsx');
  const admin = read('src/components/admin/shell/adminNavRegistry.ts');
  const css = read('src/index.css');

  it('keeps the official Return4me wordmark and original brand palette', () => {
    expect(shell).toContain('/assets/logo_wordmark_transparent.png');
    expect(css).toContain('--r4m-green: #003820');
    expect(css).toContain('--r4m-orange: #EC7E0D');
    expect(css).toContain('--r4m-cream: #FDF8EE');
    expect(css).toContain('--font-sans: "Plus Jakarta Sans"');
  });

  it('keeps the claimant workspace destinations and responsive desktop navigation', () => {
    expect(claimant).toContain("aria-label={'Account sections'}");
    expect(claimant).toContain('lg:grid-cols-[236px_minmax(0,1fr)]');
    for (const key of ["'overview'", "'lost'", "'claims'", "'notifications'"]) {
      expect(claimant).toContain(key);
    }
  });

  it('gives the Agent workspace a desktop operations rail and mobile horizontal navigation', () => {
    expect(agent).toContain('lg:grid-cols-[220px_minmax(0,1fr)]');
    expect(agent).toContain('aria-label="Agent workspace sections"');
    expect(agent).toContain('lg:flex-col');
    expect(agent).toContain('r4m-agent-nav');
    expect(css).toMatch(/\.r4m-agent-nav\s*\{[^}]*overflow-x:\s*auto/);
    expect(css).toMatch(/@media\s*\(min-width:\s*1024px\)[\s\S]*?\.r4m-agent-nav\s*\{[^}]*overflow-x:\s*visible/);
    for (const target of ['agent-work-queue', 'agent-handovers', 'agent-earnings', 'agent-payout-settings']) {
      expect(agent).toContain(`['${target}',`);
      expect(agent).toContain('href={`#${target}`}');
      expect(target === 'agent-payout-settings' ? agentView : agent).toContain(`id="${target}"`);
    }
  });

  it('keeps the Admin navigation registry as the single source of truth for all 16 sections', () => {
    const sectionIds = [
      'stats', 'claims', 'ledger', 'disputes', 'payouts', 'webhook_deliveries',
      'agents', 'found_items', 'stranded_items', 'lost_reports', 'review',
      'notifications', 'categories', 'strikes', 'audit', 'security',
    ];
    for (const id of sectionIds) {
      const declaration = new RegExp(`^\\s{8}id: '${id}',`, 'gm');
      expect(admin.match(declaration)).toHaveLength(1);
    }
  });

  it('keeps AgentHub presentation-only and avoids AI-themed visual residue', () => {
    expect(agent).not.toMatch(/\buse(State|Effect|Memo|Callback|Ref|Reducer)\s*\(/);
    expect(agent).not.toMatch(/\bfetch\s*\(/);
    const visualSources = [shell, claimant, agent, admin].join('\n').toLowerCase();
    for (const term of ['glassmorphism', 'ai-generated', 'ai-powered', 'sparkles', 'aurora-gradient']) {
      expect(visualSources).not.toContain(term);
    }
  });
});
