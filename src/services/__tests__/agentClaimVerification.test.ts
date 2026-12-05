import { describe, it, expect } from 'vitest';
import { validateAgentClaimVerification } from '../agentClaimVerification';

const complete = {
  claimantIdentityChecked: true,
  privateDetailsMatched: true,
  physicalItemMatched: true,
  documentOrSerialChecked: true,
  categorySpecificEvidenceChecked: true,
};

describe('Agent ownership verification checklist', () => {
  it('accepts a complete structured checklist', () => {
    expect(validateAgentClaimVerification(complete)).toEqual({ ok: true, value: complete });
  });

  it('refuses a missing or unchecked verification step', () => {
    expect(validateAgentClaimVerification({ ...complete, privateDetailsMatched: false }).ok).toBe(false);
    expect(validateAgentClaimVerification({ ...complete, physicalItemMatched: undefined }).ok).toBe(false);
  });

  it('refuses non-object and array payloads', () => {
    expect(validateAgentClaimVerification(null).ok).toBe(false);
    expect(validateAgentClaimVerification([]).ok).toBe(false);
  });

  it('refuses arbitrary extra fields so raw claimant data cannot be smuggled into the audit record', () => {
    expect(validateAgentClaimVerification({ ...complete, nationalIdNumber: '12345678' }).ok).toBe(false);
  });
});
