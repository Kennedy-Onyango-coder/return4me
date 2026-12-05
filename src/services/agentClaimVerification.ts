export interface AgentClaimVerification {
  claimantIdentityChecked: boolean;
  privateDetailsMatched: boolean;
  physicalItemMatched: boolean;
  documentOrSerialChecked: boolean;
  categorySpecificEvidenceChecked: boolean;
}
export type AgentClaimVerificationResult =
  | { ok: true; value: AgentClaimVerification }
  | { ok: false; error: string };
export function validateAgentClaimVerification(input: unknown): AgentClaimVerificationResult {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { ok: false, error: 'Complete the ownership verification checklist before confirming.' };
  }
  const raw = input as Record<string, unknown>;
  const allowed = new Set([
    'claimantIdentityChecked',
    'privateDetailsMatched',
    'physicalItemMatched',
    'documentOrSerialChecked',
    'categorySpecificEvidenceChecked',
  ]);
  if (Object.keys(raw).some((key) => !allowed.has(key))) {
    return { ok: false, error: 'The ownership verification record contains an unsupported field.' };
  }
  for (const key of allowed) {
    if (raw[key] !== true) {
      return { ok: false, error: 'All ownership verification checks, including category-specific evidence, must be completed before confirming.' };
    }
  }
  return {
    ok: true,
    value: {
      claimantIdentityChecked: true,
      privateDetailsMatched: true,
      physicalItemMatched: true,
      documentOrSerialChecked: true,
      categorySpecificEvidenceChecked: true,
    },
  };
}
