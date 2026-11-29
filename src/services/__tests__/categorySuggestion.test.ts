import { describe, expect, it } from 'vitest';
import { normalizeItemCategorySuggestion } from '../ocr';

const active = [
  { id: 'phone', name: 'Mobile phone' },
  { id: 'wallet', name: 'Wallet' },
];

describe('photo category suggestion normalization', () => {
  it('accepts only an exact active category ID with sufficient confidence', () => {
    expect(normalizeItemCategorySuggestion({ categoryId: 'phone', confidence: 0.92 }, active))
      .toEqual({ categoryId: 'phone', confidence: 0.92, available: true });
  });

  it('rejects model-invented category IDs rather than creating taxonomy entries', () => {
    expect(normalizeItemCategorySuggestion({ categoryId: 'new-drone', confidence: 0.99 }, active))
      .toEqual({ categoryId: null, confidence: 0, available: false });
  });

  it('returns no suggestion for ambiguous or low-confidence images', () => {
    expect(normalizeItemCategorySuggestion({ categoryId: 'wallet', confidence: 0.2 }, active).available).toBe(false);
    expect(normalizeItemCategorySuggestion({ categoryId: '', confidence: 0.1 }, active).available).toBe(false);
  });

  it('clamps confidence and refuses malformed provider output', () => {
    expect(normalizeItemCategorySuggestion({ categoryId: 'phone', confidence: 5 }, active).confidence).toBe(1);
    expect(normalizeItemCategorySuggestion(null, active).available).toBe(false);
    expect(normalizeItemCategorySuggestion({ categoryId: 'phone', confidence: 'high' }, active).available).toBe(false);
  });
});
