import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

const root = path.resolve(__dirname, '..');
// Line endings are normalised at the read: this checkout hands the files over
// with CRLF, while every multi-line pin below is written with '\n'. Without this
// a two-line pin (an `if` and the statement under it) reports a missing snippet
// that is in fact present, so the tripwire stops guarding anything on Windows.
// Normalising cannot weaken a pin — it only makes the literal compare against
// the same bytes on every platform.
const read = (file: string) => fs.readFileSync(path.join(root, file), 'utf8').replace(/\r\n/g, '\n');

const finderReport = read('routes/finderReport.ts');
const finderView = read('components/FinderView.tsx');
const ocr = read('services/ocr.ts');
const publicCategoryView = read('services/categoryPublicView.ts');

function stripComments(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/(^|[^:])\/\/[^\n]*/g, '$1');
}

function reportHandler(): string {
  const start = finderReport.indexOf("app.post('/api/items/report'");
  expect(start, 'found-item report route must exist').toBeGreaterThan(-1);
  const rest = finderReport.slice(start);
  const next = rest.slice(1).search(/\n {2}app\.[a-z]+\(/);
  return stripComments(next === -1 ? rest : rest.slice(0, next + 1));
}

describe('photo-first Finder reporting keeps category choice optional', () => {
  it('requires a real photo and item name while keeping category selection optional and editable', () => {
    const handler = reportHandler();
    expect(handler).toContain("const normalizedLocationDescription = typeof locationDescription === 'string' ? locationDescription.trim() : '';");
    expect(handler).toContain("if (!photoBase64 || !normalizedLocationDescription || !finderPhone || !finderEmail)");
    expect(handler).toContain("typeof req.body.itemName === 'string' ? req.body.itemName.trim() : ''");
    expect(handler).toContain("return res.status(400).json({ error: 'Please enter the item name.' });");
    expect(handler).not.toContain('resolveCategoryId(');
    expect(handler).not.toContain('const categoryId');
    expect(finderView).toContain('Choose or correct the item type');
    expect(finderView).toContain('value={categoryManuallySet ? categoryId : suggestedCategoryId}');
    expect(finderView).toContain('setCategoryManuallySet(true)');
  });

  it('rejects whitespace-only descriptions for explicitly selected non-sensitive categories', () => {
    const handler = reportHandler();
    expect(handler).toContain("const normalizedDescription = typeof description === 'string' ? description.trim() : '';");
    expect(handler).toContain("if (documentCategory && documentCategory.is_sensitive_document === false && !normalizedDescription)");
    expect(handler.indexOf('if (finderSelectedCategory?.is_sensitive_document === false && !normalizedDescription)')).toBeLessThan(handler.indexOf('photoSuggestion = await suggestItemCategory('));
    expect(handler).toContain('location_description: normalizedLocationDescription,');
  });

  it('stores the model output only as a suggestion and always leaves the reported category unassigned', () => {
    const handler = reportHandler();
    expect(handler).toContain('suggestItemCategory(');
    expect(handler).toContain('categories.map(category => ({ id: category.id, name: category.name_en }))');
    expect(handler).toContain('photoSuggestion?.available');
    expect(handler).toContain('category_id: null,');
    expect(handler).toContain('suggested_category_id: suggestedCategory?.id ?? null,');
    expect(handler).toContain('category_suggestion_confidence:');
    expect(ocr).toContain('normalizeItemCategorySuggestion');
    expect(ocr).toContain('confidence < 0.45');
    expect(ocr).toContain('allowedCategories.some(category => category.id === categoryId)');
  });

  it('fails open for report submission when the optional photo classifier is unavailable', () => {
    const handler = reportHandler();
    const classifier = handler.indexOf('photoSuggestion = await suggestItemCategory(');
    const classifierCatch = handler.indexOf('catch (classificationError)', classifier);
    const createItem = handler.indexOf('db.createItem(');
    expect(classifier).toBeGreaterThan(-1);
    expect(classifierCatch).toBeGreaterThan(classifier);
    expect(createItem).toBeGreaterThan(classifierCatch);
    const classifierFailureBlock = handler.slice(classifierCatch, handler.indexOf('const suggestedCategory', classifierCatch));
    expect(classifierFailureBlock).not.toContain('return res.status');
    expect(handler.slice(classifierCatch, createItem)).toContain('documentDetailsReviewed');
  });

  it('does not calculate or lock any fee during Finder reporting', () => {
    const handler = reportHandler();
    expect(handler).not.toContain('resolveItemLockedPricing');
    expect(handler).toContain('locked_total_fee: null');
    expect(handler).toContain('locked_finder_share: null');
    expect(handler).toContain('locked_agent_share: null');
    expect(handler).toContain('locked_platform_share: null');
    expect(finderView).toContain('Recovery fees are configured by Return4me and aren\'t shown during finder reporting.');
    expect(finderView).not.toContain('total_fee');
    expect(finderView).not.toContain('locked_total_fee');
    expect(publicCategoryView).not.toContain('total_fee:');
    expect(publicCategoryView).not.toContain('finder_share:');
  });
});

describe('missing categories can be suggested without blocking a found-item report', () => {
  it('offers an optional Finder proposal field, not a mandatory category dropdown', () => {
    expect(finderView).toContain('Category not listed? Suggest one (optional)');
    expect(finderView).toContain('proposedCategoryName: proposedCategoryName.trim() || undefined');
    // The drawn sentence, which keeps the same promise: the suggestion is
    // optional and submitting without it is allowed.
    expect(finderView).toContain('and you can submit without it.');
  });

  it('persists the report before attempting the optional proposal and deduplicates through the database service', () => {
    const handler = reportHandler();
    const createItem = handler.indexOf('db.createItem(');
    const createProposal = handler.indexOf('db.createCategoryProposal(');
    expect(handler).toContain('proposedCategoryName');
    expect(handler).toContain("if (normalizedCategoryProposal)");
    expect(handler).toContain("sourceRole: 'finder'");
    expect(createItem).toBeGreaterThan(-1);
    expect(createProposal).toBeGreaterThan(createItem);
    expect(handler).toContain("categoryProposalStatus = proposal.duplicate ? 'already_pending' : 'submitted'");
    expect(handler).toContain("categoryProposalStatus = 'not_submitted'");
    expect(handler).toContain('categoryProposalStatus,');
  });

  it('does not let a proposal failure undo the already-saved report', () => {
    const handler = reportHandler();
    const createItem = handler.indexOf('db.createItem(');
    const proposalTry = handler.lastIndexOf('try {', handler.indexOf('db.createCategoryProposal('));
    const proposalCatch = handler.indexOf("categoryProposalStatus = 'not_submitted'");
    const response = handler.indexOf('res.json({', proposalCatch);
    expect(createItem).toBeGreaterThan(-1);
    expect(proposalTry).toBeGreaterThan(createItem);
    expect(proposalCatch).toBeGreaterThan(proposalTry);
    expect(response).toBeGreaterThan(proposalCatch);
    expect(handler.slice(proposalCatch, response)).not.toContain('return res.status');
  });
});
