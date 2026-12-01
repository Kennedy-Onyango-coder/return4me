import { describe, expect, it } from 'vitest';
import fs from 'fs';
import path from 'path';

const read = (file: string) => fs.readFileSync(path.resolve(__dirname, file), 'utf8');
const security = read('../components/customer/CustomerAccountSecurity.tsx');
const dashboard = read('../components/CustomerDashboard.tsx');
const accountView = read('../components/CustomerAccountView.tsx');
const accountRoutes = read('../routes/customerAccount.ts');
const customerAuth = read('../services/customerAuth.ts');
const agentOps = read('../hooks/useAgentOperations.ts');

describe('claimant Account & Security workspace', () => {
  it('is a real allow-listed dashboard section with a parent-owned profile update path', () => {
    expect(dashboard).toContain("'overview' | 'lost' | 'claims' | 'notifications' | 'security'");
    expect(dashboard).toContain("security: {");
    expect(dashboard).toContain('<CustomerAccountSecurity');
    expect(accountView).toContain('onCustomerUpdated={(updated) => setCustomer');
  });

  it('uses only the existing authenticated account routes', () => {
    for (const endpoint of [
      '/api/customer/sessions',
      '/api/customer/sessions/revoke-others',
      '/api/customer/data-export',
      '/api/customer/profile',
      '/api/customer/profile/identity',
      '/api/customer/profile/identity/verify',
    ]) {
      expect(security).toContain(endpoint);
      expect(accountRoutes).toContain(endpoint);
    }
    expect(security).not.toContain('/api/customer/account/erasure');
  });

  it('handles expired sessions by returning to the existing sign-in boundary', () => {
    expect(security).toContain("if (response.status === 401)");
    expect(security).toContain('onSessionExpired();');
  });

  it('exports the server response as a download without persisting personal data in browser storage', () => {
    expect(security).toContain('new Blob([JSON.stringify(data, null, 2)]');
    expect(security).toContain('URL.createObjectURL(blob)');
    expect(security).not.toMatch(/localStorage|sessionStorage/);
  });

  it('surfaces the safe email and verification state from the authenticated customer profile', () => {
    expect(customerAuth).toContain('email: customer.email ?? null');
    expect(customerAuth).toContain('emailVerified: customer.email_verified_at != null');
    expect(security).toContain('customer.emailVerified');
  });

  it('does not claim identity changes before the existing verification route succeeds', () => {
    expect(security).toContain("data.success !== true || !data.changeId");
    expect(security).toContain("'/api/customer/profile/identity/verify'");
    expect(security).toContain('onCustomerUpdated(data.customer)');
    expect(security).toContain('Your current email remains active until you verify it.');
  });
});

describe('Agent handover camera resource lifecycle', () => {
  it('stops active camera tracks when the Agent operations hook unmounts', () => {
    const cleanupStart = agentOps.indexOf('// A modal can be dismissed by navigation');
    const cleanupEnd = agentOps.indexOf('const startHandoverCamera', cleanupStart);
    expect(cleanupStart).toBeGreaterThan(-1);
    expect(cleanupEnd).toBeGreaterThan(cleanupStart);
    const cleanup = agentOps.slice(cleanupStart, cleanupEnd);
    expect(cleanup).toContain('useEffect(() => () => {');
    expect(cleanup).toContain('stream.getTracks().forEach((track) => track.stop())');
  });

  it('stops camera tracks when handover succeeds and refuses a zero-sized camera frame', () => {
    const success = agentOps.indexOf('agentApi.confirmHandover');
    const stop = agentOps.indexOf('stopHandoverCamera();', success);
    const close = agentOps.indexOf('setPickupCodeModal(null)', success);
    expect(success).toBeGreaterThan(-1);
    expect(stop).toBeGreaterThan(success);
    expect(close).toBeGreaterThan(stop);
    expect(agentOps).toContain('if (!video.videoWidth || !video.videoHeight)');
  });

  it('stops a newly acquired stream if the preview element is unavailable', () => {
    expect(agentOps).toContain('if (!handoverVideoRef.current)');
    expect(agentOps).toContain("throw new Error('Camera preview is unavailable.')");
  });
});
