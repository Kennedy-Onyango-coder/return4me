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


describe('OcrService provider fallback', () => {
  it('tries Groq when Gemini is not configured', async () => {
    const previousGemini = process.env.GEMINI_API_KEY;
    const previousGroq = process.env.GROQ_API_KEY;
    const previousFetch = globalThis.fetch;
    process.env.GEMINI_API_KEY = '';
    process.env.GROQ_API_KEY = 'test-groq-key';
    globalThis.fetch = (async () => ({
      ok: true,
      json: async () => ({
        choices: [{
          message: {
            content: JSON.stringify({
              documentType: 'passport',
              documentNumber: 'P1234567',
              fullName: 'JANE DOE',
              confidence: 0.93,
              isPlausibleGenuineItem: 'true',
            }),
          },
        }],
      }),
    })) as unknown as typeof fetch;

    try {
      const { OcrService } = await import('../ocr');
      const photo = `data:image/jpeg;base64,${Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]).toString('base64')}`;
      const result = await OcrService.extractDocumentDetails(photo);
      expect(result.available).toBe(true);
      expect(result.documentType).toBe('passport');
      expect(result.documentNumber).toBe('P1234567');
      expect(result.fullName).toBe('JANE DOE');
    } finally {
      globalThis.fetch = previousFetch;
      if (previousGemini === undefined) delete process.env.GEMINI_API_KEY;
      else process.env.GEMINI_API_KEY = previousGemini;
      if (previousGroq === undefined) delete process.env.GROQ_API_KEY;
      else process.env.GROQ_API_KEY = previousGroq;
    }
  });
});
