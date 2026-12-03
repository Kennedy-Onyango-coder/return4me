import { describe, expect, it } from 'vitest';
import { toAdminSafeItemView } from '../adminSafeViews';

describe('Admin item operational projection', () => {
  it('includes Finder provenance and safe attributes without raw identity values', () => {
    const dto = toAdminSafeItemView({
      id: 'ITEM-1', category_id: null, finder_selected_category_id: 'student-id',
      suggested_category_id: 'academic-certificate', category_suggestion_confidence: '0.76',
      verified_category_id: 'student-id', item_name: 'Blue student card', found_date: '2026-11-30', reported_document_type: 'Student ID',
      item_attributes: { institution: 'University', qualification: 'Degree', serialNumber: 'SECRET' },
      document_number_hash: 'HMAC-SECRET', ocr_extracted_number: 'RAW-OCR-SECRET',
      ocr_extracted_name: 'FINDER-NAME-SECRET', verified_document_number: 'RAW-VERIFIED-SECRET',
      verified_name: 'AGENT-VERIFIED-NAME', photo_url: 'photo-key', is_sensitive_document: true,
      withdrawn_at: new Date('2026-12-03T08:00:00.000Z'), withdrawal_reason: 'Duplicate test report',
    });
    expect(dto.finder_selected_category_id).toBe('student-id');
    expect(dto.suggested_category_id).toBe('academic-certificate');
    expect(dto.category_suggestion_confidence).toBe('0.76');
    expect(dto.reported_document_type).toBe('Student ID');
    expect(dto.found_date).toBe('2026-11-30');
    expect(dto.withdrawn_at).toEqual(new Date('2026-12-03T08:00:00.000Z'));
    expect(dto.withdrawal_reason).toBe('Duplicate test report');
    expect(dto.archived_at).toBeNull();
    expect(dto.archive_reason).toBeNull();
    expect(dto.item_attributes).toEqual({ institution: 'University', qualification: 'Degree' });
    expect(dto.has_document_number_hash).toBe(true);
    const json = JSON.stringify(dto);
    for (const forbidden of ['HMAC-SECRET', 'RAW-OCR-SECRET', 'FINDER-NAME-SECRET', 'RAW-VERIFIED-SECRET', 'serialNumber']) {
      expect(json).not.toContain(forbidden);
    }
  });
});
