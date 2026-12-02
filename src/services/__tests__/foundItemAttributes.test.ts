import { describe, expect, it } from 'vitest';
import { normalizeFoundItemAttributes } from '../foundItemAttributes';

describe('Finder structured item attributes', () => {
  it('keeps only the supported non-sensitive attribute keys', () => {
    expect(normalizeFoundItemAttributes({
      brand: ' Samsung ',
      model: ' Galaxy S24 ',
      documentNumber: '12345678',
      fullName: 'PERSON NAME',
      imei: '123456789012345',
      unknown: 'discard me',
    })).toEqual({ brand: 'Samsung', model: 'Galaxy S24' });
  });

  it('trims, bounds and normalizes supported text values', () => {
    const result = normalizeFoundItemAttributes({
      brand: '  A'.padEnd(150, 'B'),
      colour: '  Dark   blue  ',
      institution: '  Example   University ',
      issueYear: '2025',
      serialNumber: '  SN-100  ',
    });
    expect(result.brand).toHaveLength(100);
    expect(result.colour).toBe('Dark blue');
    expect(result.institution).toBe('Example University');
    expect(result.issueYear).toBe('2025');
    expect(result.serialNumber).toBe('SN-100');
  });

  it('rejects malformed values and invalid issue years without blocking the report', () => {
    expect(normalizeFoundItemAttributes({
      model: 42,
      issueYear: '20A5',
      qualification: '   ',
    })).toEqual({});
    expect(normalizeFoundItemAttributes(null)).toEqual({});
    expect(normalizeFoundItemAttributes(['not', 'an', 'object'])).toEqual({});
  });
});
