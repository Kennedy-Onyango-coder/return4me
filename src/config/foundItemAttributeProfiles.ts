/**
 * Finder item-detail profiles keyed by canonical category IDs.
 *
 * Keep the category-to-fields mapping here rather than matching display labels
 * in JSX. Unknown/new categories fall back to the basic name/description form.
 */
export type FoundItemAttributeProfile = 'academic' | 'electronics';

const PROFILES: Record<string, FoundItemAttributeProfile> = {
  'academic-certificate': 'academic',
  'student-id': 'academic',
  'school-book': 'academic',
  smartphone: 'electronics',
  'feature-phone': 'electronics',
  tablet: 'electronics',
  laptop: 'electronics',
  smartwatch: 'electronics',
  'wireless-earphones': 'electronics',
  headphones: 'electronics',
  'usb-cable': 'electronics',
  'phone-charger': 'electronics',
  powerbank: 'electronics',
  'flash-drive-hdd': 'electronics',
  camera: 'electronics',
  'gaming-console': 'electronics',
  'memory-card': 'electronics',
};

export function foundItemAttributeProfile(categoryId: unknown): FoundItemAttributeProfile | null {
  if (typeof categoryId !== 'string') return null;
  return PROFILES[categoryId] ?? null;
}
