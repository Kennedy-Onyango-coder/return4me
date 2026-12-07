import { beforeEach, describe, expect, it, vi } from 'vitest';

const { optimizeImageBuffer } = vi.hoisted(() => ({ optimizeImageBuffer: vi.fn(async () => Buffer.from('optimized-webp')) }));
vi.mock('../imageOptimization', () => ({ optimizeImageBuffer }));

import { uploadBase64Image } from '../storage';

describe('uploadBase64Image input validation', () => {
  beforeEach(() => optimizeImageBuffer.mockClear());

  it('rejects malformed base64 before image decoding', async () => {
    await expect(uploadBase64Image('data:image/jpeg;base64,%%%not-base64%%%', 'photos'))
      .rejects.toThrow(/Invalid image data URL|Invalid base64/);
    expect(optimizeImageBuffer).not.toHaveBeenCalled();
  });

  it('rejects a declared MIME type that disagrees with the magic bytes', async () => {
    const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46]);
    const payload = `data:image/png;base64,${jpeg.toString('base64')}`;
    await expect(uploadBase64Image(payload, 'photos')).rejects.toThrow(/does not match/);
    expect(optimizeImageBuffer).not.toHaveBeenCalled();
  });

  it('rejects unsupported data URL media types', async () => {
    await expect(uploadBase64Image('data:image/svg+xml;base64,PHN2Zz4=', 'photos'))
      .rejects.toThrow(/Invalid image data URL/);
    expect(optimizeImageBuffer).not.toHaveBeenCalled();
  });

  it('rejects decoded payloads over 8MB before image decoding', async () => {
    const oversized = Buffer.alloc(8 * 1024 * 1024 + 1).toString('base64');
    await expect(uploadBase64Image(oversized, 'photos')).rejects.toThrow(/8MB/);
    expect(optimizeImageBuffer).not.toHaveBeenCalled();
  });
});
