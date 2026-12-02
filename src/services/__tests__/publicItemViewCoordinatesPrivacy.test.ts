import { describe, expect, it } from 'vitest';
import { toPublicItemView } from '../publicItemView';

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
      status: 'found',
      is_sensitive_document: false,
      photo_url: null,
    });
    expect(view).not.toHaveProperty('latitude');
    expect(view).not.toHaveProperty('longitude');
    expect(JSON.stringify(view)).not.toContain('-1.2921');
    expect(JSON.stringify(view)).not.toContain('36.8219');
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
