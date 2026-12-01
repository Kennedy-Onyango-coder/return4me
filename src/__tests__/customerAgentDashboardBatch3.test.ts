import { describe, expect, it } from 'vitest';
import fs from 'fs';
import path from 'path';

const read = (file: string) => fs.readFileSync(path.resolve(__dirname, file), 'utf8');
const customerDashboard = read('../components/CustomerDashboard.tsx');
const agentOperations = read('../hooks/useAgentOperations.ts');
const stripComments = (source: string) =>
  source.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:])\/\/[^\n]*/g, '$1');

const customerCode = stripComments(customerDashboard);
const agentCode = stripComments(agentOperations);

describe('Claimant claims session-boundary reliability', () => {
  it('returns every authenticated claims 401 to the existing sign-in boundary', () => {
    expect(customerCode).toContain('const onSessionExpiredRef = useRef(onSessionExpired);');
    expect(customerCode).toContain('onSessionExpiredRef.current = onSessionExpired;');
    expect((customerCode.match(/if \(res\.status === 401\)\s*\{\s*onSessionExpiredRef\.current\(\);/g) || []).length).toBe(4);
    expect(customerCode).toContain("fetch('/api/customer/claims', { credentials: 'same-origin' })");
    expect(customerCode).toContain("'/api/customer/claims/link/request-otp'");
    expect(customerCode).toContain("'/api/customer/claims/link/verify'");
    expect(customerCode).toContain("'/api/customer/claims/' + encodeURIComponent(claimId) + '/link'");
  });

  it('does not introduce another identity store, endpoint or notification channel', () => {
    expect(customerCode).not.toMatch(/localStorage|sessionStorage|document\.cookie|indexedDB/);
    expect(customerCode).not.toMatch(/\/api\/customer\/.*(?:sms|text-message)/i);
    expect(customerCode).toContain("credentials: 'same-origin'");
  });
});

describe('Agent queue identity and stale-response isolation', () => {
  it('accepts queue results only for the latest request and current agent token', () => {
    expect(agentCode).toContain('const queueRequestSequenceRef = useRef(0);');
    expect(agentCode).toContain('const activeTokenRef = useRef(token);');
    expect(agentCode).toContain('activeTokenRef.current = token;');
    expect(agentCode).toContain('const requestId = ++queueRequestSequenceRef.current;');
    expect((agentCode.match(/requestId !== queueRequestSequenceRef\.current \|\| activeTokenRef\.current !== token/g) || []).length).toBe(2);
    expect(agentCode).toContain('if (requestId === queueRequestSequenceRef.current && activeTokenRef.current === token)');
    expect(agentCode).toContain('agentApi.getQueue(token)');
  });

  it('clears previous-agent queue, profile and earnings data at every token boundary', () => {
    const effectStart = agentCode.indexOf('useEffect(() => {\n    queueRequestSequenceRef.current += 1;');
    const effectEnd = agentCode.indexOf('}, [token]);', effectStart);
    expect(effectStart).toBeGreaterThan(-1);
    expect(effectEnd).toBeGreaterThan(effectStart);
    const effect = agentCode.slice(effectStart, effectEnd);
    for (const setter of [
      'setExpectedDropoffs([])',
      'setHoldingPickups([])',
      'setAgentProfile(null)',
      'setAgentEarnings(null)',
      "setAgentStatus('pending')",
      'if (token) void fetchQueues()',
    ]) expect(effect).toContain(setter);
  });

  it('adds no polling timer or additional queue endpoint', () => {
    expect(agentCode).not.toMatch(/setInterval\s*\(|setTimeout\s*\(/);
    expect((agentCode.match(/agentApi\.getQueue\(token\)/g) || []).length).toBe(1);
  });
});
