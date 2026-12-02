/**
 * Structured, non-document item details supplied by the Finder.
 *
 * This allow-list intentionally excludes names, identity/document numbers,
 * IMEI values and other personal identifiers. Those values remain transient
 * in the Finder's review session until a separately approved encrypted
 * document-data workflow exists.
 */
export const FOUND_ITEM_ATTRIBUTE_LIMITS = {
  brand: 100,
  model: 120,
  colour: 60,
  serialNumber: 120,
  institution: 160,
  qualification: 160,
  issueYear: 4,
} as const;

export type FoundItemAttributeKey = keyof typeof FOUND_ITEM_ATTRIBUTE_LIMITS;
export type FoundItemAttributes = Partial<Record<FoundItemAttributeKey, string>>;

export function normalizeFoundItemAttributes(value: unknown): FoundItemAttributes {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const source = value as Record<string, unknown>;
  const normalized: FoundItemAttributes = {};

  for (const key of Object.keys(FOUND_ITEM_ATTRIBUTE_LIMITS) as FoundItemAttributeKey[]) {
    const candidate = source[key];
    if (typeof candidate !== 'string') continue;
    const cleaned = candidate.trim().replace(/\s+/g, ' ').slice(0, FOUND_ITEM_ATTRIBUTE_LIMITS[key]);
    if (!cleaned) continue;
    if (key === 'issueYear' && !/^\d{4}$/.test(cleaned)) continue;
    normalized[key] = cleaned;
  }

  return normalized;
}
