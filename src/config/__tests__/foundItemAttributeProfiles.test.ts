import { describe, expect, it } from 'vitest';
import { foundItemAttributeProfile } from '../foundItemAttributeProfiles';

describe('category-specific Finder attribute profiles', () => {
  it('shows academic details for academic records and student IDs', () => {
    expect(foundItemAttributeProfile('academic-certificate')).toBe('academic');
    expect(foundItemAttributeProfile('student-id')).toBe('academic');
    expect(foundItemAttributeProfile('school-book')).toBe('academic');
  });

  it('shows make/model details for supported electronics and accessories', () => {
    for (const id of [
      'smartphone', 'feature-phone', 'tablet', 'laptop', 'smartwatch',
      'wireless-earphones', 'headphones', 'usb-cable', 'phone-charger',
      'powerbank', 'flash-drive-hdd', 'camera', 'gaming-console', 'memory-card',
    ]) {
      expect(foundItemAttributeProfile(id)).toBe('electronics');
    }
  });

  it('does not invent a profile for unknown or malformed categories', () => {
    expect(foundItemAttributeProfile('new-unconfigured-category')).toBeNull();
    expect(foundItemAttributeProfile(null)).toBeNull();
  });
});

import fs from 'node:fs';
import path from 'node:path';
import { FOUND_ITEM_CATEGORY_PROFILE_COVERAGE } from '../foundItemAttributeProfiles';

const databaseTs = fs.readFileSync(path.resolve(import.meta.dirname, '..', '..', 'db', 'database.ts'), 'utf8');
function seededCategoryIds(): string[] {
  const start = databaseTs.indexOf('const list = [');
  const end = databaseTs.indexOf('// Derives Recovery Fee Engine inputs');
  if (start < 0 || end <= start) throw new Error('Could not locate canonical category seed');
  return [...databaseTs.slice(start, end).matchAll(/\bid:\s*"([^"]+)"/g)].map(match => match[1]);
}

describe('Finder field profiles cover the complete canonical category catalogue', () => {
  it('assigns every seeded category an explicit profile or an intentional basic form', () => {
    const seeded = seededCategoryIds();
    expect(seeded.length).toBeGreaterThan(40);
    expect(Object.keys(FOUND_ITEM_CATEGORY_PROFILE_COVERAGE).sort()).toEqual([...seeded].sort());
    for (const id of seeded) {
      const expected = FOUND_ITEM_CATEGORY_PROFILE_COVERAGE[id];
      expect(foundItemAttributeProfile(id)).toBe(expected === 'basic' ? null : expected);
    }
  });

  it('keeps future Admin-created categories on the safe basic form until configured', () => {
    expect(foundItemAttributeProfile('admin-created-future-category')).toBeNull();
  });
});
