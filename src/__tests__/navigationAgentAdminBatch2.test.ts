import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const read = (file: string) => readFileSync(join(process.cwd(), 'src', file), 'utf8');

describe('agent and admin navigation batch N-03/N-04', () => {
  it('provides agent in-page navigation to all four existing workspace areas', () => {
    const hub = read('components/agent/AgentHub.tsx');
    const agent = read('components/AgentView.tsx');
    for (const id of ['agent-work-queue', 'agent-handovers', 'agent-earnings', 'agent-payout-settings']) {
      expect(hub + agent).toContain(id);
    }
    expect(hub).toContain('aria-label="Agent workspace sections"');
    expect(hub).toContain('href={`#${target}`}');
  });

  it('uses the same registry for desktop and mobile Admin destinations', () => {
    const admin = read('components/AdminView.tsx');
    const drawer = read('components/admin/shell/MobileDrawer.tsx');
    const registry = read('components/admin/shell/adminNavRegistry.ts');
    expect(admin).toContain('ADMIN_NAV_GROUPS.map((group)');
    expect(drawer).toContain('visibleAdminNavGroups(sections)');
    expect(registry).toContain("label: 'Manual Review'");
    expect(admin).not.toContain('<span>Manual Review</span>');
    const desktopStart = admin.indexOf('className="r4m-admin-nav');
    const desktopEnd = admin.indexOf('</nav>', desktopStart);
    expect(desktopStart).toBeGreaterThan(-1);
    expect(desktopEnd).toBeGreaterThan(desktopStart);
    const desktopNav = admin.slice(desktopStart, desktopEnd);
    expect(desktopNav).not.toContain('<Coins size={ICON_SIZE.metadata}');
  });

  it('allowlists URL-backed Admin sections without replacing authorization', () => {
    const admin = read('components/AdminView.tsx');
    expect(admin).toContain('ADMIN_SECTION_IDS.includes(requested as AdminSectionId)');
    expect(admin).toContain("window.history.pushState(window.history.state, '', target)");
    expect(admin).toContain("window.addEventListener('popstate', onPopState)");
    expect(admin).toContain('!token && (');
  });
});
