import { describe, expect, it } from 'vitest';
import { filterAdminAgents, hasUsableCoordinates } from './agentDirectory';

const agents = [
  { id: 'AG-001', business_name: 'Central Hub', contact_phone: '+254700111222', contact_email: 'central@example.test', mpesa_till_or_paybill: '123456', location_address: 'Nairobi CBD', status: 'active' },
  { id: 'AG-002', business_name: 'Coast Services', contact_phone: '+254700333444', contact_email: 'coast@example.test', mpesa_till_or_paybill: null, location_address: 'Mombasa', status: 'pending' },
  { id: 'AG-003', business_name: 'West Point', contact_phone: null, contact_email: null, mpesa_till_or_paybill: '654321', location_address: 'Kisumu', status: 'suspended' },
];

describe('Admin Agent Directory filtering', () => {
  it('matches all established searchable fields without changing row data', () => {
    for (const search of ['central', '254700333444', 'coast@example.test', '654321', 'nairobi cbd', 'AG-003']) {
      expect(filterAdminAgents(agents, { search, status: 'all' })).toHaveLength(1);
    }
    expect(filterAdminAgents(agents, { search: '  ', status: 'all' })).toEqual(agents);
  });

  it('composes search and status filters', () => {
    expect(filterAdminAgents(agents, { search: 'hub', status: 'active' }).map((agent) => agent.id)).toEqual(['AG-001']);
    expect(filterAdminAgents(agents, { search: '', status: 'pending' }).map((agent) => agent.id)).toEqual(['AG-002']);
    expect(filterAdminAgents(agents, { search: 'central', status: 'pending' })).toEqual([]);
  });

  it('ignores optional fields that are not strings', () => {
    const rows = [{ id: 'AG-004', business_name: 42, contact_phone: null, status: 'active' }];
    expect(filterAdminAgents(rows, { search: '42', status: 'all' })).toEqual([]);
    expect(filterAdminAgents(rows, { search: '', status: 'all' })).toEqual(rows);
  });

  it('does not mutate the source array or its rows', () => {
    const snapshot = structuredClone(agents);
    const result = filterAdminAgents(agents, { search: 'coast', status: 'all' });
    expect(result).toHaveLength(1);
    expect(agents).toEqual(snapshot);
  });
});

describe('Admin Agent Directory coordinate display', () => {
  it('treats zero latitude and longitude as valid coordinates', () => {
    expect(hasUsableCoordinates(0, 0)).toBe(true);
    expect(hasUsableCoordinates('0', '36.8219')).toBe(true);
    expect(hasUsableCoordinates('-1.2921', 0)).toBe(true);
  });

  it('rejects missing, blank, malformed and out-of-range coordinates', () => {
    for (const [latitude, longitude] of [
      [null, '36.82'],
      ['', '36.82'],
      ['  ', '36.82'],
      ['1.29junk', '36.82'],
      ['91', '36.82'],
      ['-1.29', '181'],
      [Number.NaN, '36.82'],
    ] as const) {
      expect(hasUsableCoordinates(latitude, longitude)).toBe(false);
    }
  });
});
