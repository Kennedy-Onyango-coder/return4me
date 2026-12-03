import { describe, expect, it } from 'vitest';
import { deflateSync } from 'node:zlib';
import { isValidSensitiveBlurPreviewDataUrl } from '../sensitiveBlurPreviewValidation';

function crc32(bytes: Buffer): number {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const typeBytes = Buffer.from(type, 'ascii');
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBytes, data])), 0);
  return Buffer.concat([length, typeBytes, data, crc]);
}

function makePng(width = 64, height = 64): string {
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const scanlines = Buffer.alloc(height * (1 + width * 4));
  const image = Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', deflateSync(scanlines)),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
  return `data:image/png;base64,${image.toString('base64')}`;
}

describe('sensitive blurred preview validation', () => {
  it('accepts a complete 64x64 PNG only', () => {
    expect(isValidSensitiveBlurPreviewDataUrl(makePng())).toBe(true);
  });

  it('rejects larger images, non-PNG data and malformed payloads', () => {
    expect(isValidSensitiveBlurPreviewDataUrl(makePng(128, 128))).toBe(false);
    expect(isValidSensitiveBlurPreviewDataUrl(makePng().replace('data:image/png', 'data:image/jpeg'))).toBe(false);
    expect(isValidSensitiveBlurPreviewDataUrl('not-an-image')).toBe(false);
    expect(isValidSensitiveBlurPreviewDataUrl(null)).toBe(false);
  });

  it('rejects a PNG whose chunk integrity check fails', () => {
    const valid = makePng();
    const bytes = Buffer.from(valid.slice('data:image/png;base64,'.length), 'base64');
    bytes[bytes.length - 5] ^= 0xff;
    expect(isValidSensitiveBlurPreviewDataUrl(`data:image/png;base64,${bytes.toString('base64')}`)).toBe(false);
  });
});
