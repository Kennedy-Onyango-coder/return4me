import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

describe('Agent ownership verification route contract', () => {
  const source = fs.readFileSync(path.resolve(process.cwd(), 'src/routes/agentOps.ts'), 'utf8');
  const start = source.indexOf("app.post('/api/agents/claims/:claimId/confirm-viewing'");
  const end = source.indexOf("app.post('/api/agents/confirm-handover'", start);
  const body = source.slice(start, end);

  it('validates the server-supplied checklist before the claim transition', () => {
    expect(body).toContain('validateAgentClaimVerification(req.body?.verification)');
    expect(body).toContain("item.status !== 'at_agent'");
    expect(body).toContain('canCreateClaim(item)');
    expect(body.indexOf('validateAgentClaimVerification')).toBeLessThan(body.indexOf('transitionClaimStatus'));
  });

  it('stores only structured check outcomes and keeps the response projection minimal', () => {
    expect(body).toContain("event: 'AGENT_OWNERSHIP_VERIFICATION'");
    expect(body).toContain('checks: verification.value');

    // Inspect the actual response expression, not the explanatory comments
    // above it (which deliberately name fields the route must never expose).
    const responseStart = body.indexOf('return res.json({');
    const responseEnd = body.indexOf('});', responseStart);
    const responseProjection = body.slice(responseStart, responseEnd + 3);
    expect(responseProjection).toContain('id: updatedClaim.id');
    expect(responseProjection).toContain('status: updatedClaim.status');
    expect(responseProjection).toContain('agent_confirmed_at: updatedClaim.agent_confirmed_at');
    expect(responseProjection).not.toContain('owner_id_proof_url');
    expect(responseProjection).not.toContain('security_answers');
  });
});
