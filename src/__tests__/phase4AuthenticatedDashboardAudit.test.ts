import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '../..');
const read = (relative: string) => fs.readFileSync(path.join(root, relative), 'utf8');

describe('Phase 4.2 + 4.3 authenticated dashboard browser acceptance', () => {
  const browserAudit = read('scripts/audit-browser.mjs');
  const agentRoutes = read('src/routes/agentOps.ts');
  const agentPayoutRoutes = read('src/routes/agentPayoutSettings.ts');
  const agentView = read('src/components/AgentView.tsx');
  const adminRoutes = read('src/server.ts');
  const adminView = read('src/components/AdminView.tsx');

  it('uses isolated synthetic Agent and Admin sessions, never live credentials', () => {
    expect(browserAudit).toContain('synthetic-agent-token-for-browser-audit-only');
    expect(browserAudit).toContain('syntheticAdminToken');
    expect(browserAudit).toContain('localStorage.removeItem(\'agent_token\')');
    expect(browserAudit).toContain('localStorage.removeItem(\'admin_token\')');
    expect(browserAudit).toContain("Network.setBlockedURLs");
    expect(browserAudit).toContain("urls: ['https://*', 'http://*.com/*']");
  });

  it('provides the authenticated Agent Hub with a synthetic, non-sensitive queue and masked payout view', () => {
    expect(browserAudit).toContain("'/api/agents/queue'");
    expect(browserAudit).toContain("'Synthetic Audit Agent'");
    expect(browserAudit).toContain("'/api/agents/payout-settings'");
    expect(browserAudit).toContain("'••••••••5678'");
    expect(browserAudit).toContain('Authenticated Agent Hub acceptance failed');
    expect(browserAudit).toContain('/__audit/agent-queue-mode?mode=error');
    expect(browserAudit).toContain('Authenticated Agent queue error state failed');
    expect(browserAudit).toContain('Authenticated Agent queue retry did not recover');
    expect(browserAudit).toContain("innerText.trim()==='Try again'");
    expect(agentView).toContain("agentStatus === 'active' && agentProfile");
    expect(agentRoutes).toContain("app.get('/api/agents/queue', authenticateJWT, requireActiveAgent");
  });

  it('keeps agent operational and payout routes behind authenticated active-agent middleware', () => {
    const routeLines = [...agentRoutes.matchAll(/app\.(?:get|post|put|patch|delete)\(\s*['"]\/api\/agents\/[^'"]+['"]([^\n]*)/g)]
      .map((match) => match[1]);
    expect(routeLines.length).toBeGreaterThan(0);
    for (const middleware of routeLines) {
      expect(middleware).toContain('authenticateJWT');
      expect(middleware).toContain('requireActiveAgent');
    }
    const payoutAgentRoutes = [...agentPayoutRoutes.matchAll(/app\.(?:get|post)\(\s*['"]\/api\/agents\/[^'"]+['"]([\s\S]{0,160}?)(?:async\s*\()/g)]
      .map((match) => match[1]);
    expect(payoutAgentRoutes.length).toBeGreaterThan(0);
    for (const middleware of payoutAgentRoutes) {
      expect(middleware).toContain('authenticateJWT');
      expect(middleware).toContain('requireActiveAgent');
    }
  });

  it('keeps combined settlement approval and payout behind both named permissions and re-authentication', () => {
    const routeStart = adminRoutes.indexOf("app.post('/api/admin/claims/:id/settlement/approve-and-pay'");
    expect(routeStart).toBeGreaterThan(-1);
    const route = adminRoutes.slice(routeStart, routeStart + 1800);
    expect(route).toContain('authenticateJWT');
    expect(route).toContain('requireCurrentAdminSession');
    expect(route).toContain('requireAdminPermission(ADMIN_PERMISSIONS.CLAIMS_SETTLEMENT_APPROVE)');
    expect(route).toContain('requireAdminPermission(ADMIN_PERMISSIONS.CLAIMS_SETTLEMENT_INITIATE)');
    expect(route).toContain('adminSettlementPayoutLimiter');
    expect(route).toContain('checkAdminPayoutReauthentication(req, password)');
  });

  it('loads the authenticated Admin console from synthetic, zero-value read-only data', () => {
    expect(browserAudit).toContain("'/api/admin/dashboard'");
    expect(browserAudit).toContain('pendingAgentsCount: 0');
    expect(browserAudit).toContain('pendingSettlements: []');
    expect(browserAudit).toContain('Authenticated Admin console acceptance failed');
    expect(adminView).toContain("fetch('/api/admin/dashboard'");
    expect(adminView).toContain('response.status === 401 || response.status === 403');
    expect(adminRoutes).toContain("app.get('/api/admin/dashboard', authenticateJWT, requireCurrentAdminSession");
  });
});
