/**
 * Pure client-side filtering for the Admin Agent Directory.
 *
 * The dashboard payload remains the source of truth; this helper only narrows
 * the already-loaded rows for display and never requests, mutates, or persists
 * agent data. Non-string optional fields are ignored safely.
 */
export interface AdminAgentDirectoryFilters {
  search: string;
  status: string;
}

const SEARCH_FIELDS = [
  'business_name',
  'contact_phone',
  'contact_email',
  'mpesa_till_or_paybill',
  'location_address',
  'id',
] as const;

function searchableValue(value: unknown): string {
  return typeof value === 'string' ? value.toLocaleLowerCase() : '';
}

export function filterAdminAgents<T extends Record<string, unknown>>(
  agents: readonly T[],
  filters: AdminAgentDirectoryFilters,
): T[] {
  const query = filters.search.trim().toLocaleLowerCase();
  return agents.filter((agent) => {
    const matchesSearch =
      !query || SEARCH_FIELDS.some((field) => searchableValue(agent[field]).includes(query));
    const matchesStatus = filters.status === 'all' || agent.status === filters.status;
    return matchesSearch && matchesStatus;
  });
}

/**
 * True when both stored coordinates are usable for the map/location view.
 * Numeric zero is a valid coordinate; truthiness checks incorrectly hid
 * locations on the equator or prime meridian.
 */
export function hasUsableCoordinates(latitude: unknown, longitude: unknown): boolean {
  const read = (value: unknown): number | null => {
    if (typeof value === 'number') return Number.isFinite(value) ? value : null;
    if (typeof value !== 'string' || value.trim() === '') return null;
    const parsed = Number(value.trim());
    return Number.isFinite(parsed) ? parsed : null;
  };
  const lat = read(latitude);
  const lon = read(longitude);
  return lat !== null && lon !== null && lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180;
}
