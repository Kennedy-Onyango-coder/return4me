import sharp from 'sharp';

export interface ImageOptimizationProfile {
  maxDimension: number;
  quality: number;
  effort: number;
  purpose: 'identity-evidence' | 'ordinary-photo' | 'sensitive-preview';
}

/**
 * Identity evidence is deliberately treated differently from ordinary photos.
 * It is private and receives a larger pixel ceiling and very high WebP quality
 * so small printed text remains readable. Other uploads are optimized for
 * quick mobile delivery. All output is re-encoded, auto-oriented and stripped
 * of source metadata by Sharp's default output behaviour.
 */
export function imageOptimizationProfile(prefix: string): ImageOptimizationProfile {
  if (prefix === 'agent-ids' || prefix === 'id-proofs') {
    return { maxDimension: 2800, quality: 96, effort: 5, purpose: 'identity-evidence' };
  }
  if (prefix === 'sensitive-previews') {
    return { maxDimension: 1400, quality: 80, effort: 4, purpose: 'sensitive-preview' };
  }
  return { maxDimension: 1920, quality: 83, effort: 4, purpose: 'ordinary-photo' };
}

/**
 * Convert a validated image buffer into a lightweight WebP image. Animated
 * inputs are read as multi-page images so Sharp can retain their frame sequence.
 * Pixel limits and failOn:error make malformed or decompression-bomb inputs
 * fail closed before the object is written to storage.
 */
export async function optimizeImageBuffer(input: Buffer, prefix: string): Promise<Buffer> {
  const profile = imageOptimizationProfile(prefix);
  return sharp(input, {
    failOn: 'error',
    limitInputPixels: 40_000_000,
    animated: true,
    sequentialRead: true,
  })
    .rotate()
    .resize({
      width: profile.maxDimension,
      height: profile.maxDimension,
      fit: 'inside',
      withoutEnlargement: true,
    })
    .webp({
      quality: profile.quality,
      effort: profile.effort,
      smartSubsample: true,
    })
    .toBuffer();
}

/**
 * Facebook and X media upload endpoints have a narrower/less predictable
 * format contract than browsers. Convert the stored WebP derivative to a
 * compact JPEG at the provider boundary so WebP storage never breaks social
 * publishing. This derivative is transient and is not stored in Backblaze.
 */
export async function toSocialJpegBuffer(input: Buffer): Promise<Buffer> {
  return sharp(input, {
    failOn: 'error',
    limitInputPixels: 40_000_000,
    sequentialRead: true,
  })
    .rotate()
    .resize({
      width: 1600,
      height: 1600,
      fit: 'inside',
      withoutEnlargement: true,
    })
    .jpeg({ quality: 88, progressive: true })
    .toBuffer();
}
