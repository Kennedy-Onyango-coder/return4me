import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(__dirname, '../..');
const route = fs.readFileSync(path.resolve(root, 'src/routes/agentOps.ts'), 'utf8');
const panel = fs.readFileSync(path.resolve(root, 'src/components/agent/AgentVerificationPanel.tsx'), 'utf8');

describe('Agent document identity category privacy', () => {
  it('rejects document identity values for non-sensitive categories at the API boundary', () => {
    expect(route).toContain('const isSensitiveDocument = verifiedCategory.is_sensitive_document !== false');
    expect(route).toContain('Document identity values are only accepted for sensitive-document categories.');
    expect(route).toContain('name: isSensitiveDocument ? (name ?? null) : null');
    expect(route).toContain('document_number: isSensitiveDocument ? (documentNumber ?? null) : null');
  });

  it('hides document identity controls until a resolved sensitive category is selected', () => {
    expect(panel).toContain('categories.find((category: any) => category.id === verifyCategoryId) &&');
    expect(panel).toContain('?.is_sensitive_document !== false && (');
    expect(panel).toContain("setVerifyDocNumber('')");
    expect(panel).toContain("setVerifyName('')");
  });
});
