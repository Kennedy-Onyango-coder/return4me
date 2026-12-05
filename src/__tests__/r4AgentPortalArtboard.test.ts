import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');

describe('R4 Agent Portal artboard composition', () => {
  const app = read('src/App.tsx');
  const shell = read('src/components/dashboard/DashboardShell.tsx');
  const css = read('src/styles/r4m-ui/r4-agent-portal-overrides.css');
  const agent = read('src/components/AgentView.tsx');
  const hub = read('src/components/agent/AgentHub.tsx');

  it('mounts the existing AgentView inside the dedicated Agent artboard root', () => {
    expect(app).toContain('<R4mPage page="agent" className="r4m-agent-portal-page">');
    expect(app).toContain('categories={categories}');
    expect(app).toContain('refreshCategories={fetchCategories}');
  });

  it('applies full-page entrance motion to the authenticated shell, not only its content', () => {
    expect(shell).toContain("surface === 'agent' ? 'r4m-agent-shell' : ''");
    expect(css).toContain('.r4m-agent-shell');
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    expect(css).toContain('.r4m-agent-portal-page > .w-full.fade-in');
  });

  it('keeps the Agent artboard responsive and keyboard-visible', () => {
    expect(css).toContain('@media (max-width: 760px)');
    expect(css).toContain('.r4m-agent-portal-page :focus-visible');
    expect(css).toContain('outline-offset: 2px');
    expect(css).toContain('max-width: 1360px');
  });

  it('retains existing operational APIs and agent workflow components', () => {
    expect(agent).toContain("fetch('/api/auth/request-otp'");
    expect(agent).toContain('useAgentOperations({ token, refreshCategories, categories })');
    expect(agent).toContain('handleConfirmHandover');
    expect(agent).toContain('uploadAgentDocuments');
    expect(hub).toContain('AgentVerificationPanel');
    expect(hub).toContain('AgentRejectionPanel');
    expect(hub).toContain('maskPayoutDestinationForLog');
  });

  it('does not replace the existing server-owned custody, claim or payout safeguards', () => {
    expect(agent).toContain('pickupCodeModal');
    expect(agent).toContain('handleConfirmViewing');
    expect(agent).toContain('PERSONAL_MPESA_PAYOUT_METHOD');
    expect(hub).toContain('processingItemId');
  });
});
