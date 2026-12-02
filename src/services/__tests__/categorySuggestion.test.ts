import { describe, expect, it } from 'vitest';
import { normalizeItemCategorySuggestion, suggestItemCategory } from '../ocr';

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


describe('photo category provider fallback', () => {
  it('uses Groq when Gemini is not configured and still enforces the active-category allow-list', async () => {
    const previousGemini = process.env.GEMINI_API_KEY;
    const previousGroq = process.env.GROQ_API_KEY;
    const previousFetch = globalThis.fetch;
    process.env.GEMINI_API_KEY = '';
    process.env.GROQ_API_KEY = 'test-groq-key';
    globalThis.fetch = (async () => ({
      ok: true,
      json: async () => ({
        choices: [{ message: { content: JSON.stringify({ categoryId: 'phone', confidence: 0.91 }) } }],
      }),
    })) as unknown as typeof fetch;
    try {
      const photo = `data:image/jpeg;base64,${Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]).toString('base64')}`;
      await expect(suggestItemCategory(photo, active)).resolves.toEqual({
        categoryId: 'phone', confidence: 0.91, available: true,
      });
    } finally {
      globalThis.fetch = previousFetch;
      if (previousGemini === undefined) delete process.env.GEMINI_API_KEY;
      else process.env.GEMINI_API_KEY = previousGemini;
      if (previousGroq === undefined) delete process.env.GROQ_API_KEY;
      else process.env.GROQ_API_KEY = previousGroq;
    }
  });

  it('keeps low-confidence Groq classifications unavailable', async () => {
    const previousGemini = process.env.GEMINI_API_KEY;
    const previousGroq = process.env.GROQ_API_KEY;
    const previousFetch = globalThis.fetch;
    process.env.GEMINI_API_KEY = '';
    process.env.GROQ_API_KEY = 'test-groq-key';
    globalThis.fetch = (async () => ({
      ok: true,
      json: async () => ({
        choices: [{ message: { content: JSON.stringify({ categoryId: 'phone', confidence: 0.2 }) } }],
      }),
    })) as unknown as typeof fetch;
    try {
      const photo = `data:image/jpeg;base64,${Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]).toString('base64')}`;
      await expect(suggestItemCategory(photo, active)).resolves.toEqual({
        categoryId: null, confidence: 0, available: false,
      });
    } finally {
      globalThis.fetch = previousFetch;
      if (previousGemini === undefined) delete process.env.GEMINI_API_KEY;
      else process.env.GEMINI_API_KEY = previousGemini;
      if (previousGroq === undefined) delete process.env.GROQ_API_KEY;
      else process.env.GROQ_API_KEY = previousGroq;
    }
  });
});
