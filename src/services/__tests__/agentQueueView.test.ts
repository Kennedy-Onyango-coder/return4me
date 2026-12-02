import { describe, expect, it } from 'vitest';
import { toAgentQueueItemView } from '../agentQueueView';

describe('Agent queue item projection', () => {
  it('keeps operational Finder context while excluding identity, contact, tracking and finance fields', () => {
    const dto = toAgentQueueItemView({
      id: 'ITEM-1', item_name: 'Black leather wallet', description: 'Black wallet with a silver clasp',
      category_id: null, finder_selected_category_id: 'wallet-with-contents', suggested_category_id: 'empty-wallet',
      category_suggestion_confidence: '0.82', reported_document_type: 'National ID',
      item_attributes: { brand: 'Samsung', model: 'A55', colour: 'Black', serialNumber: 'SERIAL-SECRET', imei: 'IMEI-SECRET' },
      photo_url: 'private-photo-key', found_date: '2026-12-01', location_description: 'Eastleigh, Nairobi', found_county: 'Nairobi',
      administrative_unit_id: null, created_at: '2026-12-02T08:00:00.000Z', status: 'awaiting_dropoff',
      is_sensitive_document: true, isDescriptionOnly: false, flaggedForReview: true, verification_status: 'pending',
      finder_phone: '+254700000000', finder_email: 'finder@example.test', document_number_hash: 'HMAC-SECRET',
      verified_document_number: 'PLAINTEXT-SECRET', ocr_extracted_number: 'OCR-SECRET', ocr_extracted_name: 'FINDER-NAME',
      tracking_token_hash: 'TRACKING-SECRET', latitude: -1.2, longitude: 36.8,
      locked_total_fee: 500, locked_agent_share: 100,
    }, { 'wallet-with-contents': 'Wallet with contents', 'empty-wallet': 'Empty wallet' });
    expect(dto.category_name).toBe('Wallet with contents');
    expect(dto.finder_selected_category_name).toBe('Wallet with contents');
    expect(dto.suggested_category_name).toBe('Empty wallet');
    expect(dto.category_suggestion_confidence).toBe(0.82);
    expect(dto.reported_document_type).toBe('National ID');
    expect(dto.found_date).toBe('2026-12-01');
    expect(dto.item_attributes).toEqual({ brand: 'Samsung', model: 'A55', colour: 'Black' });
    for (const forbidden of ['finder_phone', 'finder_email', 'document_number_hash', 'verified_document_number',
      'ocr_extracted_number', 'ocr_extracted_name', 'tracking_token_hash', 'latitude', 'longitude',
      'locked_total_fee', 'locked_agent_share']) expect(dto).not.toHaveProperty(forbidden);
  });
});
