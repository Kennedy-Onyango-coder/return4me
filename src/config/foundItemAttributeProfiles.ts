/**
 * Finder item-detail profiles keyed by canonical category IDs.
 *
 * Keep the category-to-fields mapping here rather than matching display labels
 * in JSX. Unknown/new categories fall back to the basic name/description form.
 */
export type FoundItemAttributeProfile = 'academic' | 'electronics';

/**
 * Explicit coverage for every canonical seeded category. "basic" is an
 * intentional decision to use the core item-name/description form; categories
 * added later by Admin safely fall back to that same neutral form until their
 * fields are explicitly designed and reviewed.
 */
export const FOUND_ITEM_CATEGORY_PROFILE_COVERAGE: Record<string, FoundItemAttributeProfile | 'basic'> = {
  'national-id': 'basic',
  passport: 'basic',
  'birth-certificate': 'basic',
  'work-permit-visa': 'basic',
  'kra-nhif-nssf': 'basic',
  'insurance-document': 'basic',
  'id-lanyard-badge': 'basic',
  'other-document': 'basic',
  'academic-certificate': 'academic',
  'student-id': 'academic',
  'driving-licence': 'basic',
  'vehicle-logbook': 'basic',
  'number-plate': 'basic',
  'title-deed': 'basic',
  'cash-money': 'basic',
  'atm-credit-card': 'basic',
  'wallet-with-contents': 'basic',
  'empty-wallet': 'basic',
  'bag-with-documents': 'basic',
  'bag-no-docs': 'basic',
  smartphone: 'electronics',
  'feature-phone': 'electronics',
  tablet: 'electronics',
  laptop: 'electronics',
  smartwatch: 'electronics',
  'wireless-earphones': 'electronics',
  headphones: 'electronics',
  camera: 'electronics',
  'gaming-console': 'electronics',
  powerbank: 'electronics',
  'phone-charger': 'electronics',
  'usb-cable': 'electronics',
  'flash-drive-hdd': 'electronics',
  'memory-card': 'electronics',
  'bunch-of-keys': 'basic',
  'single-key': 'basic',
  padlock: 'basic',
  jewelry: 'basic',
  'optical-sunglasses': 'basic',
  'school-book': 'academic',
  bible: 'basic',
  novel: 'basic',
  'notebook-diary': 'basic',
  'other-item': 'basic',
  umbrella: 'basic',
  bicycle: 'basic',

  'office-access-card': 'basic', 'sim-card': 'basic', 'vehicle-key-fob': 'basic', 'helmet': 'basic',
  'router-mifi': 'electronics', 'computer-accessory': 'electronics', 'desktop-computer': 'electronics', 'printer-scanner': 'electronics',
  'clothing-uniform': 'basic', 'shoes-footwear': 'basic', 'sports-equipment': 'basic', 'musical-instrument': 'basic',
  'tools-toolkit': 'basic', 'water-bottle-flask': 'basic', 'suitcase-luggage': 'basic',
};

const PROFILES: Record<string, FoundItemAttributeProfile> = Object.fromEntries(
  Object.entries(FOUND_ITEM_CATEGORY_PROFILE_COVERAGE)
    .filter((entry): entry is [string, FoundItemAttributeProfile] => entry[1] !== 'basic'),
);

export function foundItemAttributeProfile(categoryId: unknown): FoundItemAttributeProfile | null {
  if (typeof categoryId !== 'string') return null;
  return PROFILES[categoryId] ?? null;
}
