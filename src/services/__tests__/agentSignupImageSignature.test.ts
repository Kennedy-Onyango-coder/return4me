import { describe, expect, it } from 'vitest';
import { isBrowserDisplayableImageSignature, isValidImageSignature } from '../imageSignature';

const dataUrl = (mime: string, base64: string) => `data:${mime};base64,${base64}`;

describe('agent signup image format contract', () => {
  it('accepts browser-displayable JPEG, PNG and WEBP signatures', () => {
    expect(isBrowserDisplayableImageSignature(dataUrl('image/jpeg', '/9j/AA=='))).toBe(true);
    expect(isBrowserDisplayableImageSignature(dataUrl('image/png', 'iVBORw0KGgo='))).toBe(true);
    expect(isBrowserDisplayableImageSignature(dataUrl('image/webp', 'UklGRgAAAABXRUJQ'))).toBe(true);
  });

  it('rejects HEIC for signup previews while retaining the general signature validator', () => {
    const heic = Buffer.from('00000018667479706865696300000000', 'hex').toString('base64');
    expect(isValidImageSignature(heic)).toBe(true);
    expect(isBrowserDisplayableImageSignature(heic)).toBe(false);
  });

  it('fails closed for malformed or empty input', () => {
    expect(isBrowserDisplayableImageSignature('')).toBe(false);
    expect(isBrowserDisplayableImageSignature('not-an-image')).toBe(false);
  });
});
