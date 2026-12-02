import { describe, it, expect } from 'vitest';
import { maskPublicName, maskPublicDocumentNumber, safePublicLocation, buildSafePublicClues } from '../publicRecognition';

describe('maskPublicName', () => {
  it('masks a standard two-part name exactly per spec: "Kennedy Onyango" -> "K****** O******"', () => {
    expect(maskPublicName('Kennedy Onyango')).toBe('K****** O******');
  });

  it('handles a one-name person', () => {
    expect(maskPublicName('Madonna')).toBe('M******');
  });

  it('handles a very short name safely without throwing or exposing more than the mask allows', () => {
    expect(maskPublicName('Jo')).toBe('J*');
    expect(maskPublicName('A')).toBe('A');
  });

  it('never exposes a third or later name part, even masked', () => {
    const result = maskPublicName('Kennedy Otieno Onyango Junior');
    expect(result).toBe('K****** O*****');
    expect(result).not.toMatch(/Onyango|Junior/i);
    expect(result?.split(' ').length).toBe(2);
  });

  it('handles missing names safely', () => {
    expect(maskPublicName(null)).toBeNull();
    expect(maskPublicName(undefined)).toBeNull();
    expect(maskPublicName('')).toBeNull();
    expect(maskPublicName('   ')).toBeNull();
  });

  it('never exposes the full original name as a literal substring of the result', () => {
    const result = maskPublicName('Kennedy Onyango');
    expect(result).not.toContain('ennedy');
    expect(result).not.toContain('nyango');
  });

  it('collapses extra internal whitespace correctly', () => {
    expect(maskPublicName('Kennedy    Onyango')).toBe('K****** O******');
  });
});

describe('maskPublicDocumentNumber', () => {
  it('national_id style shows first 2 digits only: "12345678" -> "12******"', () => {
    expect(maskPublicDocumentNumber('12345678', 'national_id')).toBe('12******');
  });

  it('passport style shows first character only: "A1234567" -> "A*******"', () => {
    expect(maskPublicDocumentNumber('A1234567', 'passport')).toBe('A*******');
  });

  it('driving_licence style shows first character only', () => {
    expect(maskPublicDocumentNumber('KX123456', 'driving_licence')).toBe('K*******');
  });

  it('card style shows only the last 4 digits, PCI-style: "•••• 4821"', () => {
    expect(maskPublicDocumentNumber('4111111111114821', 'card')).toBe('•••• 4821');
  });

  it('"none" style never shows a clue at all, regardless of input', () => {
    expect(maskPublicDocumentNumber('12345678', 'none')).toBeNull();
  });

  it('generic (default/unknown) style shows first character only', () => {
    expect(maskPublicDocumentNumber('XYZ987654', 'generic')).toBe('X********');
    expect(maskPublicDocumentNumber('XYZ987654', 'some-future-unmapped-style')).toBe('X********');
  });

  it('never exposes the full number for any style', () => {
    for (const style of ['national_id', 'passport', 'driving_licence', 'card', 'generic']) {
      const result = maskPublicDocumentNumber('123456789', style);
      expect(result).not.toBe('123456789');
    }
  });

  it('never exposes CVV/PIN/security-code-shaped short numbers beyond what the style allows', () => {
    // A short input still gets masked, never shown in full.
    expect(maskPublicDocumentNumber('123', 'card')).not.toBe('123');
    expect(maskPublicDocumentNumber('12', 'national_id')).not.toBe('12');
  });

  it('handles missing document numbers safely', () => {
    expect(maskPublicDocumentNumber(null, 'national_id')).toBeNull();
    expect(maskPublicDocumentNumber(undefined, 'national_id')).toBeNull();
    expect(maskPublicDocumentNumber('', 'national_id')).toBeNull();
  });
});

// P13 DEFECT (fixed): an extractor sentinel is not a value. The OCR schema types
// documentNumber/fullName as "string or null", so a model that cannot read a
// field commonly returns the literal STRING "NULL" rather than JSON null. Nothing
// upstream normalized it, so it reached these maskers looking like real data and
// produced a FABRICATED public recognition clue ("NULL" -> "N***" / "NU**").
// A sentinel must behave exactly like a missing value: no clue at all.
describe('extractor sentinels never become public recognition clues (P13 fix)', () => {
  const sentinels = ['NULL', 'null', 'Null', 'N/A', 'n/a', 'NIL', 'none', 'None', 'undefined', 'UNKNOWN', '-', '--'];

  it('maskPublicName returns no name clue for any sentinel spelling', () => {
    for (const s of sentinels) {
      expect(maskPublicName(s), `sentinel ${s} must not produce a name clue`).toBeNull();
    }
  });

  it('maskPublicDocumentNumber returns no number clue for any sentinel and style', () => {
    for (const s of sentinels) {
      for (const style of ['national_id', 'passport', 'driving_licence', 'card', 'generic']) {
        expect(
          maskPublicDocumentNumber(s, style),
          `sentinel ${s} must not produce a document clue for style ${style}`,
        ).toBeNull();
      }
    }
  });

  it('the literal sentinel cannot reappear through buildSafePublicClues', () => {
    const clues = buildSafePublicClues(
      {
        is_sensitive_document: true,
        verification_status: 'confirmed_as_reported',
        verified_name: 'NULL',
        verified_document_number: 'NULL',
        verified_found_area: 'Nairobi',
      },
      { public_clue_style: 'national_id' },
    );
    expect(clues.nameClue).toBeNull();
    expect(clues.documentNumberClue).toBeNull();
  });

  it('real values are still masked exactly as before, and only EXACT sentinels are dropped', () => {
    expect(maskPublicName('Kennedy Onyango')).toBe('K****** O******');
    expect(maskPublicDocumentNumber('12345678', 'national_id')).toBe('12******');
    // A real value that merely begins with "Null" is untouched.
    expect(maskPublicName('Nullman Ochieng')).toBe('N****** O******');
    expect(maskPublicDocumentNumber('NULLA123', 'generic')).toBe('N*******');
  });
});

describe('safePublicLocation', () => {
  it('keeps an "Area, Town" style location as-is', () => {
    expect(safePublicLocation('Eastleigh, Nairobi')).toBe('Eastleigh, Nairobi');
  });

  it('reduces a multi-comma address down to area + last segment only', () => {
    expect(safePublicLocation('Plot 42, Jogoo Road, Eastleigh, Nairobi')).toBe('Plot 42, Nairobi');
  });

  it('never exposes an exact street address or house number pattern beyond what was given', () => {
    // The function doesn't invent new info — it just never expands a
    // short free-text description into something more specific than given.
    const result = safePublicLocation('Near the blue gate, House No. 14, Off Argwings Kodhek Road, Kilimani, Nairobi');
    expect(result.split(',').length).toBeLessThanOrEqual(2);
  });

  it('falls back to a short word-limited snippet for a single free-text phrase', () => {
    const result = safePublicLocation('somewhere near the big roundabout in town');
    expect(result.split(/\s+/).length).toBeLessThanOrEqual(3);
  });

  it('handles missing location safely', () => {
    expect(safePublicLocation(null)).toBe('Kenya');
    expect(safePublicLocation(undefined)).toBe('Kenya');
    expect(safePublicLocation('')).toBe('Kenya');
  });
});

describe('buildSafePublicClues', () => {
  it('uses a pre-masked HMAC-derived clue when plaintext is intentionally absent', () => {
    const clues = buildSafePublicClues(
      {
        is_sensitive_document: true,
        verification_status: 'confirmed_as_reported',
        verified_name: 'Kennedy Onyango',
        verified_document_number: null,
        verified_document_number_clues: { national_id: '12******' },
        verified_found_area: 'Eastleigh, Nairobi',
      },
      { public_clue_style: 'national_id' },
    );
    expect(clues.documentNumberClue).toBe('12******');
  });

  it('sensitive item: uses verified fields, produces masked name + masked number + safe location', () => {
    const clues = buildSafePublicClues(
      {
        is_sensitive_document: true,
        verification_status: 'confirmed_as_reported',
        verified_name: 'Kennedy Onyango',
        verified_document_number: '12345678',
        verified_found_area: 'Eastleigh, Nairobi',
      },
      { public_clue_style: 'national_id' }
    );
    expect(clues.nameClue).toBe('K****** O******');
    expect(clues.documentNumberClue).toBe('12******');
    expect(clues.location).toBe('Eastleigh, Nairobi');
  });

  it('non-sensitive item: never produces a name or document clue, regardless of what data is present; description clue comes only from verified_description', () => {
    const clues = buildSafePublicClues(
      {
        is_sensitive_document: false,
        verification_status: 'confirmed_as_reported',
        verified_name: 'Should Never Appear',
        verified_document_number: '99999999',
        verified_found_area: 'Westlands, Nairobi',
        verified_description: 'A black backpack with a red zipper.',
      },
      { public_clue_style: 'generic' }
    );
    expect(clues.nameClue).toBeNull();
    expect(clues.documentNumberClue).toBeNull();
    expect(clues.location).toBe('Westlands, Nairobi');
    expect(clues.description).toBe('A black backpack with a red zipper.');
  });

  // P0 FAIL-CLOSED REGRESSION: this used to fall back to
  // ocr_extracted_name/ocr_extracted_number/location_description whenever
  // verified_* fields were null, on the theory that verification "hadn't
  // happened yet". That was backwards — see the fail-closed comment on
  // buildSafePublicClues in publicRecognition.ts. Now it throws instead of
  // ever substituting raw, unverified data, for both sensitive and
  // non-sensitive items.
  it('throws (never falls back to raw Finder/OCR data) when verification_status is not confirmed_as_reported/corrected', () => {
    expect(() =>
      buildSafePublicClues(
        {
          is_sensitive_document: true,
          verification_status: 'pending',
          verified_name: null,
          verified_document_number: null,
          verified_found_area: null,
        },
        { public_clue_style: 'national_id' }
      )
    ).toThrow();
  });

  it('throws for a non-sensitive item too — the fail-closed guarantee applies identically regardless of sensitivity', () => {
    expect(() =>
      buildSafePublicClues(
        {
          is_sensitive_document: false,
          verification_status: 'pending',
          verified_found_area: null,
          verified_description: null,
        },
        { public_clue_style: 'generic' }
      )
    ).toThrow();
  });

  it('throws when verification_status is null or undefined entirely', () => {
    expect(() =>
      buildSafePublicClues(
        { is_sensitive_document: true, verification_status: null },
        { public_clue_style: 'national_id' }
      )
    ).toThrow();
    expect(() =>
      buildSafePublicClues(
        { is_sensitive_document: true, verification_status: undefined },
        { public_clue_style: 'national_id' }
      )
    ).toThrow();
  });

  it('a "rejected" verification_status is NOT treated as verified — rejected items must also refuse public recognition', () => {
    expect(() =>
      buildSafePublicClues(
        { is_sensitive_document: true, verification_status: 'rejected' },
        { public_clue_style: 'national_id' }
      )
    ).toThrow();
  });

  it('a genuinely verified item with legitimately null verified_name (nothing was ever there) returns null, not a thrown error — null after verification is a valid answer, not a signal to refuse', () => {
    const clues = buildSafePublicClues(
      {
        is_sensitive_document: true,
        verification_status: 'confirmed_as_reported',
        verified_name: null,
        verified_document_number: null,
        verified_found_area: 'Kibera, Nairobi',
      },
      { public_clue_style: 'national_id' }
    );
    expect(clues.nameClue).toBeNull();
    expect(clues.documentNumberClue).toBeNull();
    expect(clues.location).toBe('Kibera, Nairobi');
  });

  it('the resulting clues are never sufficient to reconstruct the original full values', () => {
    const clues = buildSafePublicClues(
      {
        is_sensitive_document: true,
        verification_status: 'confirmed_as_reported',
        verified_name: 'Kennedy Onyango',
        verified_document_number: '12345678',
        verified_found_area: 'Eastleigh, Nairobi',
      },
      { public_clue_style: 'national_id' }
    );
    expect(clues.nameClue).not.toContain('Kennedy');
    expect(clues.nameClue).not.toContain('Onyango');
    expect(clues.documentNumberClue).not.toBe('12345678');
    expect(clues.documentNumberClue).not.toContain('345678');
  });
});
