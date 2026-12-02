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
