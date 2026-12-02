import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(__dirname, '../..');
const finder = fs.readFileSync(path.resolve(root, 'src/components/FinderView.tsx'), 'utf8');
const finderRoute = fs.readFileSync(path.resolve(root, 'src/routes/finderReport.ts'), 'utf8');
const server = fs.readFileSync(path.resolve(root, 'src/server.ts'), 'utf8');

describe('Finder document-type and privacy hand-off', () => {
  it('sends the editable document type only after Finder review and persists it as unverified context', () => {
    expect(finder).toContain('reportedDocumentType: documentDetailsReviewed ? extractedDocumentType.trim() || undefined : undefined');
    expect(finderRoute).toContain('const reportedDocumentType = typeof req.body.reportedDocumentType');
    expect(finderRoute).toContain('reported_document_type: reportedDocumentType || null');
  });

  it('Admin review never writes plaintext OCR number or holder name', () => {
    const start = server.indexOf("app.post('/api/admin/items/:id/review'");
    expect(start).toBeGreaterThan(-1);
    const body = server.slice(start, server.indexOf("app.post('/api/admin/items/:id/unassign'", start));
    expect(body).toContain('documentNumberHash = hashDocument(ocrExtractedNumber)');
    expect(body).toContain('ocr_extracted_number: null');
    expect(body).toContain('ocr_extracted_name: null');
    expect(body).toContain('document_number_hash: documentNumberHash');
    expect(body).toContain('document_name_fuzzy: documentNameFuzzy');
    expect(body).toContain('const isSensitiveDocument = Boolean(identityCategory && identityCategory.is_sensitive_document !== false)');
    expect(body).toContain('Document identity values are only accepted for sensitive-document categories.');
    expect(body).not.toContain('ocr_extracted_number: isDescriptionOnly');
    expect(body).not.toContain('ocr_extracted_name: isDescriptionOnly');
  });

  it('resumes publication only after Admin review and assignment audit work has completed', () => {
    const start = server.indexOf("app.post('/api/admin/items/:id/review'");
    const body = server.slice(start, server.indexOf("app.post('/api/admin/items/:id/unassign'", start));
    const assignmentAuditAndNotify = body.indexOf('if (assignedAgentId)');
    const release = body.indexOf('shouldResumeFoundItemPublicationAfterAdminReview');
    const response = body.indexOf('res.json({');
    expect(assignmentAuditAndNotify).toBeGreaterThan(-1);
    expect(release).toBeGreaterThan(assignmentAuditAndNotify);
    expect(response).toBeGreaterThan(release);
    expect(body).toContain('SocialService.broadcastVerifiedItem');
  });

  it('does not let the manual-review route overwrite an Agent-verified category', () => {
    const start = server.indexOf("app.post('/api/admin/items/:id/review'");
    const body = server.slice(start, server.indexOf("app.post('/api/admin/items/:id/unassign'", start));
    expect(body).toContain('validatedCategoryId !== existingItem.verified_category_id');
    expect(body).toContain('existingItem.verified_category_id ? existingItem.category_id : validatedCategoryId');
  });
});
