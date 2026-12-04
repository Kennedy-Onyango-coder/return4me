import { describe, expect, it } from 'vitest';
import sharp from 'sharp';
import { imageOptimizationProfile, optimizeImageBuffer } from '../imageOptimization';

describe('central image optimization', () => {
  it('uses a higher-quality, larger profile for private identity evidence', () => {
    expect(imageOptimizationProfile('agent-ids')).toMatchObject({
      maxDimension: 2800,
      quality: 96,
      purpose: 'identity-evidence',
    });
    expect(imageOptimizationProfile('id-proofs')).toMatchObject({
      maxDimension: 2800,
      quality: 96,
      purpose: 'identity-evidence',
    });
  });

  it('uses a smaller profile for ordinary photos and sensitive previews', () => {
    expect(imageOptimizationProfile('items')).toMatchObject({
      maxDimension: 1920,
      quality: 83,
      purpose: 'ordinary-photo',
    });
    expect(imageOptimizationProfile('sensitive-previews')).toMatchObject({
      maxDimension: 1400,
      quality: 80,
      purpose: 'sensitive-preview',
    });
  });

  it('re-encodes ordinary uploads as smaller WebP images within the delivery dimension ceiling', async () => {
    const input = await sharp({
      create: { width: 3200, height: 1800, channels: 3, background: { r: 48, g: 92, b: 65 } },
    }).jpeg({ quality: 95 }).toBuffer();

    const optimized = await optimizeImageBuffer(input, 'items');
    const metadata = await sharp(optimized).metadata();

    expect(metadata.format).toBe('webp');
    expect(metadata.width).toBe(1920);
    expect(metadata.height).toBe(1080);
    expect(optimized.length).toBeLessThan(input.length);
  });

  it('keeps identity evidence at a higher resolution and strips source metadata', async () => {
    const input = await sharp({
      create: { width: 3200, height: 1800, channels: 3, background: { r: 245, g: 244, b: 238 } },
    }).jpeg({ quality: 95 }).withMetadata({ orientation: 1 }).toBuffer();

    const optimized = await optimizeImageBuffer(input, 'agent-ids');
    const metadata = await sharp(optimized).metadata();

    expect(metadata.format).toBe('webp');
    expect(metadata.width).toBe(2800);
    expect(metadata.height).toBe(1575);
    expect(metadata.exif).toBeUndefined();
  });

  it('rejects corrupt image bytes rather than writing an invalid object', async () => {
    await expect(optimizeImageBuffer(Buffer.from('not an image'), 'items')).rejects.toThrow();
  });
});
