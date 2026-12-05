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

  it('stores only structured check outcomes in the audit record', () => {
    expect(body).toContain("event: 'AGENT_OWNERSHIP_VERIFICATION'");
    expect(body).toContain('checks: verification.value');
    expect(body).not.toContain('owner_id_proof_url');
    expect(body).not.toContain('security_answers');
  });
});
