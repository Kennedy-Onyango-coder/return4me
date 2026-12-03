import { describe, expect, it } from 'vitest';
import { toPublicItemView } from '../publicItemView';
import { toLostReportMatchCandidateView } from '../lostReportMatchView';

describe('public item view GPS privacy', () => {
  it('never exposes precise Finder coordinates used for Agent routing', () => {
    const view = toPublicItemView({
      id: 'ITEM-PRIVACY-1',
      category_id: 'phone',
      latitude: -1.2921,
      longitude: 36.8219,
      found_county: 'Nairobi',
      administrative_unit_id: 'NBI-WST',
      location_description: 'Near the station',
      found_date: '2026-12-01',
      created_at: '2026-12-02T08:30:00.000Z',
      status: 'found',
      is_sensitive_document: false,
      photo_url: null,
    }, {
      business_name: 'Westlands Service Centre',
      location_address: '12 Example Road, Westlands, Nairobi',
      contact_phone: '254711222333',
    });
    expect(view.found_date).toBe('2026-12-01');
    expect(view.created_at).toBe('2026-12-02T08:30:00.000Z');
    expect(view.agent.business_name).toBe('Westlands Service Centre');
    expect(view.agent.rough_area).toBe('12 Example Road');
    expect(JSON.stringify(view)).not.toContain('254711222333');
    expect(JSON.stringify(view)).not.toContain('12 Example Road, Westlands, Nairobi');
    expect(view).not.toHaveProperty('latitude');
    expect(view).not.toHaveProperty('longitude');
    expect(JSON.stringify(view)).not.toContain('-1.2921');
    expect(JSON.stringify(view)).not.toContain('36.8219');
  });
});


describe('claimant possible-match item name privacy', () => {
  it('includes a non-sensitive Finder item name in the possible-match DTO', () => {
    const view = toLostReportMatchCandidateView({
      id: 'ITEM-MATCH-NAME',
      category_id: 'wallet',
      item_name: 'Black leather wallet',
      is_sensitive_document: false,
      photo_url: 'photo-key',
      location_description: 'Westlands, Nairobi',
      found_county: 'Nairobi',
      description: 'Engraved clasp',
      created_at: '2026-12-02T08:00:00.000Z',
    }, { signals: {} });
    expect(view.item_name).toBe('Black leather wallet');
  });

  it('keeps sensitive-document Finder labels out of possible-match cards', () => {
    const view = toLostReportMatchCandidateView({
      id: 'ITEM-MATCH-PRIVATE',
      category_id: 'passport',
      item_name: 'Passport belonging to a named person',
      is_sensitive_document: true,
      photo_url: 'private-photo-key',
      location_description: 'Westlands, Nairobi',
      found_county: 'Nairobi',
      description: 'Private details',
      created_at: '2026-12-02T08:00:00.000Z',
    }, { signals: {} });
    expect(view.item_name).toBeNull();
    expect(JSON.stringify(view)).not.toContain('Passport belonging');
  });
});

describe('public item identity and attribute privacy', () => {
  it('shows a non-sensitive Finder item name but never structured private attributes or document type', () => {
    const view = toPublicItemView({
      id: 'ITEM-PUBLIC-NAME',
      category_id: 'wallet',
      item_name: 'Black leather wallet',
      reported_document_type: 'National ID',
      item_attributes: { brand: 'Private brand', model: 'Private model', colour: 'Black' },
      is_sensitive_document: false,
      status: 'found',
      photo_url: null,
    });
    expect(view.item_name).toBe('Black leather wallet');
    expect(view).not.toHaveProperty('reported_document_type');
    expect(view).not.toHaveProperty('item_attributes');
    expect(JSON.stringify(view)).not.toContain('Private brand');
    expect(JSON.stringify(view)).not.toContain('National ID');
  });

  it('does not expose a Finder item name or document type for sensitive documents', () => {
    const view = toPublicItemView({
      id: 'ITEM-PRIVATE-DOC',
      category_id: 'national-id',
      item_name: 'Passport belonging to a named person',
      reported_document_type: 'Passport',
      item_attributes: { institution: 'Private institution', qualification: 'Private qualification' },
      is_sensitive_document: true,
      status: 'found',
      photo_url: null,
    });
    expect(view.item_name).toBeNull();
    expect(view).not.toHaveProperty('reported_document_type');
    expect(view).not.toHaveProperty('item_attributes');
    expect(JSON.stringify(view)).not.toContain('Passport belonging');
    expect(JSON.stringify(view)).not.toContain('Private institution');
  });
});

describe('public item photo delivery', () => {
  it('uses a stable item-scoped route for S3 keys and expiring signatures', () => {
    const keyView = toPublicItemView({
      id: 'R4M-PHOTO01',
      photo_url: 'photos/item-photo.jpg',
      is_sensitive_document: false,
      status: 'at_agent',
    });
    expect(keyView.photo_url).toBe('/api/items/R4M-PHOTO01/photo');

    const signedView = toPublicItemView({
      id: 'R4M-PHOTO02',
      photo_url: 'https://s3.example.test/bucket/photo.jpg?X-Amz-Signature=abc',
      is_sensitive_document: false,
      status: 'at_agent',
    });
    expect(signedView.photo_url).toBe('/api/items/R4M-PHOTO02/photo');
  });

  it('keeps data URIs and existing public URLs, but never publishes sensitive photos', () => {
    expect(toPublicItemView({
      id: 'R4M-PHOTO03',
      photo_url: 'https://images.example.test/item.jpg',
      is_sensitive_document: false,
    }).photo_url).toBe('https://images.example.test/item.jpg');

    expect(toPublicItemView({
      id: 'R4M-PHOTO04',
      photo_url: 'data:image/jpeg;base64,AA==',
      is_sensitive_document: false,
    }).photo_url).toBe('data:image/jpeg;base64,AA==');

    expect(toPublicItemView({
      id: 'R4M-PHOTO05',
      photo_url: 'photos/private-id.jpg',
      is_sensitive_document: true,
    }).photo_url).toBeNull();
  });
});
