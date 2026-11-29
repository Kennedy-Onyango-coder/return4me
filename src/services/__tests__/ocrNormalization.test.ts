import { describe, expect, it } from 'vitest';
import { normalizeOcrProviderResult } from '../ocr';

describe('normalizeOcrProviderResult', () => {
  it('normalizes valid extracted document details', () => {
    expect(normalizeOcrProviderResult({
      documentType: 'PASSPORT',
      documentNumber: '  A1234567  ',
      fullName: '  jane   doe ',
      confidence: 0.91,
      isPlausibleGenuineItem: 'true',
    })).toEqual({
      documentType: 'passport',
      documentNumber: 'A1234567',
      fullName: 'JANE DOE',
      confidence: 0.91,
      flaggedForReview: false,
      available: true,
    });
  });

  it('does not invent a national ID when the provider has no usable result', () => {
    expect(normalizeOcrProviderResult({ confidence: 0 })).toEqual({
      documentType: null,
      documentNumber: null,
      fullName: null,
      confidence: 0,
      flaggedForReview: true,
      available: false,
    });
  });

  it('rejects unknown document types while preserving genuinely extracted text', () => {
    const result = normalizeOcrProviderResult({
      documentType: 'made-up-category',
      documentNumber: 'X-19',
      fullName: null,
      confidence: 0.8,
    });
    expect(result.documentType).toBeNull();
    expect(result.documentNumber).toBe('X-19');
    expect(result.available).toBe(true);
    expect(result.flaggedForReview).toBe(true);
  });

  it('clamps invalid confidence and marks incomplete extraction for review', () => {
    const result = normalizeOcrProviderResult({
      documentType: 'national-id',
      documentNumber: '12345678',
      fullName: 'A Person',
      confidence: 4,
    });
    expect(result.confidence).toBe(1);
    expect(result.flaggedForReview).toBe(false);
  });

  it('rejects malformed provider payloads', () => {
    expect(normalizeOcrProviderResult(null).available).toBe(false);
    expect(normalizeOcrProviderResult([]).available).toBe(false);
    expect(normalizeOcrProviderResult({ documentType: 12, documentNumber: {}, fullName: false }).available).toBe(false);
  });

  it('bounds extracted fields before they reach the form', () => {
    const result = normalizeOcrProviderResult({
      documentType: 'national-id',
      documentNumber: 'N'.repeat(200),
      fullName: 'A'.repeat(300),
      confidence: 0.2,
    });
    expect(result.documentNumber).toHaveLength(120);
    expect(result.fullName).toHaveLength(200);
    expect(result.flaggedForReview).toBe(true);
  });
});
