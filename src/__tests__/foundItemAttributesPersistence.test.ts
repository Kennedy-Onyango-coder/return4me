import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(__dirname, '..');
const read = (file: string) => fs.readFileSync(path.join(root, file), 'utf8');

describe('smart Finder item detail persistence boundaries', () => {
  it('persists only the non-sensitive item attribute allow-list', () => {
    const route = read('routes/finderReport.ts');
    const normalizer = read('services/foundItemAttributes.ts');
    expect(route).toContain('normalizeFoundItemAttributes(req.body.itemAttributes)');
    expect(route).toContain('item_attributes: itemAttributes');
    expect(route).toContain('reportedDocumentType');
    expect(route).toContain('reported_document_type: reportedDocumentType || null');
    expect(normalizer).toContain('brand: 100');
    expect(normalizer).not.toContain('serialNumber:');
    expect(normalizer).not.toContain('documentNumber:');
    expect(normalizer).not.toContain('fullName:');
    expect(normalizer).not.toContain('imei:');
  });

  it('keeps extracted document names and numbers out of the report payload and database writes', () => {
    const finder = read('components/FinderView.tsx');
    const route = read('routes/finderReport.ts');
    const database = read('db/database.ts');
    expect(finder).not.toContain('extractedName: extractedName');
    expect(finder).not.toContain('extractedNumber: extractedNumber');
    expect(finder).toContain('confirmedDocumentNumber: documentDetailsReviewed ? extractedNumber.trim() || undefined : undefined');
    // GROUP C v2 — the document-details card now carries the ARTBOARD's own
    // field ids (x1/x2/x3 in reference/jsx/ReportFound--step-2-document.tsx),
    // so the pin names the drawn id together with the drawn label it belongs to
    // rather than the retired `finder-document-type` id. What it guards is
    // unchanged: the `Document type` input is rendered with its own id, so the
    // drawn `<label htmlFor>` still points at a real control.
    expect(finder).toContain("<FinderField id=\"x1\" label={'Document type'}>");
    expect(finder).toContain('value={extractedDocumentType}');
    expect(finder).toContain('reportedDocumentType: documentDetailsReviewed ? extractedDocumentType.trim() || undefined : undefined');
    expect(finder).toContain('if (isSensitive && (extractedDocumentType || extractedName || extractedNumber) && !documentDetailsReviewed)');
    expect(route).toContain('req.body.documentDetailsReviewed === true');
    expect(route).toContain('hashDocument(confirmedDocumentNumber)');
    expect(route).toContain('Boolean(documentCategory && documentCategory.is_sensitive_document !== false)');
    expect(route).toContain('if (confirmedDocumentNumber && !isDocumentCategory)');
    expect(route).toContain('document_number_hash: saltedHash');
    expect(route).toContain('ocr_extracted_number: null');
    expect(route).toContain('ocr_extracted_name: null');
    expect(database).not.toContain('ocr_extracted_number: item.extractedNumber');
    expect(database).not.toContain('ocr_extracted_name: item.extractedName');
  });

  it('validates and stores the Finder-selected active category separately from the image suggestion', () => {
    const route = read('routes/finderReport.ts');
    const schema = read('db/schema.ts');
    const migration = read('db/index.ts');
    expect(route).toContain('finderSelectedCategoryId');
    expect(route).toContain('finderSelectedCategory?.id ?? null');
    expect(schema).toContain('finder_selected_category_id:');
    expect(migration).toContain('ADD COLUMN IF NOT EXISTS finder_selected_category_id');
    expect(schema).toContain('reported_document_type:');
    expect(migration).toContain('ADD COLUMN IF NOT EXISTS reported_document_type');
    expect(schema).toContain('verified_document_number_clues:');
    expect(migration).toContain('ADD COLUMN IF NOT EXISTS verified_document_number_clues');
    expect(route).toContain('suggested_category_id: suggestedCategory?.id ?? null');
  });

  it('uses neutral customer and operational language rather than AI-branded UI', () => {
    const finder = read('components/FinderView.tsx');
    const agent = read('components/agent/AgentVerificationPanel.tsx');
    expect(finder).toContain('Possible item type:');
    expect(finder).not.toMatch(/\bAI\b|artificial intelligence|robot assistant/i);
    expect(agent).toContain('Suggested item type — not verified');
    expect(agent).not.toMatch(/\bAI\b|model confidence|robot assistant/i);
  });
});
