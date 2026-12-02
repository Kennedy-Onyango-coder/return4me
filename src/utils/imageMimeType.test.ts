import { describe, expect, it } from 'vitest';
import { detectSupportedImageMimeType, normalizeSupportedImageDataUrl } from './imageMimeType';

function dataUri(mime: string, bytes: number[]): string {
  return `data:${mime};base64,${btoa(String.fromCharCode(...bytes))}`;
}

const jpeg = [0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46];
const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00];
const webp = [0x52, 0x49, 0x46, 0x46, 0x00, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50];

describe('browser-safe Finder image intake', () => {
  it.each([
    ['image/jpeg', jpeg],
    ['image/png', png],
    ['image/webp', webp],
  ])('recognizes %s from its byte signature', (mime, bytes) => {
    expect(detectSupportedImageMimeType(dataUri(mime, bytes))).toBe(mime);
  });

  it('recognizes valid image bytes even when the browser MIME label is generic', () => {
    expect(detectSupportedImageMimeType(dataUri('application/octet-stream', jpeg))).toBe('image/jpeg');
  });

  it('normalizes a misleading MIME label to the verified image type', () => {
    expect(normalizeSupportedImageDataUrl(dataUri('image/png', jpeg))).toBe(dataUri('image/jpeg', jpeg));
  });

  it('accepts raw base64 when the signature is supported', () => {
    expect(detectSupportedImageMimeType(btoa(String.fromCharCode(...png)))).toBe('image/png');
  });

  it('rejects unsupported and malformed image payloads', () => {
    expect(detectSupportedImageMimeType(dataUri('image/heic', [0, 0, 0, 0, 0x66, 0x74, 0x79, 0x70]))).toBeNull();
    expect(detectSupportedImageMimeType('data:image/jpeg;base64,not-base64!')).toBeNull();
    expect(normalizeSupportedImageDataUrl('data:image/jpeg;base64,')).toBeNull();
  });
});
