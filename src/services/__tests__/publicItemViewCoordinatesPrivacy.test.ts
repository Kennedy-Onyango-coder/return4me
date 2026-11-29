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
