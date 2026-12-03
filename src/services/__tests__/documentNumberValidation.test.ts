import { describe, expect, it } from 'vitest';
import { isValidConfirmedDocumentNumber } from '../documentNumberValidation';

describe('Finder-confirmed document number validation', () => {
  it('accepts numeric Kenyan National ID values', () => {
    expect(isValidConfirmedDocumentNumber('12345678')).toBe(true);
  });

  it('preserves and accepts leading zeroes and ordinary identifier punctuation', () => {
    expect(isValidConfirmedDocumentNumber('0012345678')).toBe(true);
    expect(isValidConfirmedDocumentNumber('AB-001234/56')).toBe(true);
    expect(isValidConfirmedDocumentNumber('A 123456 B')).toBe(true);
  });

  it('accepts an empty optional document number', () => {
    expect(isValidConfirmedDocumentNumber('')).toBe(true);
  });

  it('rejects ASCII control characters', () => {
    expect(isValidConfirmedDocumentNumber('1234\n5678')).toBe(false);
    expect(isValidConfirmedDocumentNumber('1234\u00005678')).toBe(false);
    expect(isValidConfirmedDocumentNumber('1234\u007f5678')).toBe(false);
  });

  it('rejects values longer than the existing 120-character limit', () => {
    expect(isValidConfirmedDocumentNumber('1'.repeat(120))).toBe(true);
    expect(isValidConfirmedDocumentNumber('1'.repeat(121))).toBe(false);
  });
});
