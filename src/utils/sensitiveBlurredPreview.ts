/**
 * Creates a deliberately low-resolution, blurred PNG copy for sensitive-item
 * social notices. The original upload remains private and is never transformed
 * in-place. The server accepts only the fixed 64x64 PNG output from this path.
 */
export async function createSensitiveBlurredPreviewDataUrl(source: string): Promise<string> {
  if (typeof Image === 'undefined' || typeof document === 'undefined') {
    throw new Error('Image preview generation is unavailable in this browser.');
  }
  const image = new Image();
  image.decoding = 'async';
  image.src = source;
  await new Promise<void>((resolve, reject) => {
    image.onload = () => resolve();
    image.onerror = () => reject(new Error('The selected image could not be decoded.'));
  });
  if (!image.naturalWidth || !image.naturalHeight) {
    throw new Error('The selected image has no readable dimensions.');
  }
  // Downsample first so small printed details cannot survive even if a
  // browser lacks CanvasRenderingContext2D.filter support.
  const thumbnail = document.createElement('canvas');
  thumbnail.width = 16;
  thumbnail.height = 16;
  const thumbnailContext = thumbnail.getContext('2d');
  if (!thumbnailContext) throw new Error('A protected image preview could not be created.');
  thumbnailContext.fillStyle = '#E9ECE7';
  thumbnailContext.fillRect(0, 0, 16, 16);
  const scale = Math.min(16 / image.naturalWidth, 16 / image.naturalHeight);
  const width = Math.max(1, image.naturalWidth * scale);
  const height = Math.max(1, image.naturalHeight * scale);
  thumbnailContext.drawImage(image, (16 - width) / 2, (16 - height) / 2, width, height);

  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('A protected image preview could not be created.');
  context.fillStyle = '#E9ECE7';
  context.fillRect(0, 0, 64, 64);
  context.imageSmoothingEnabled = false;
  context.filter = 'blur(5px)';
  context.drawImage(thumbnail, 0, 0, 64, 64);
  context.filter = 'none';
  const preview = canvas.toDataURL('image/png');
  if (!preview.startsWith('data:image/png;base64,')) throw new Error('The protected preview could not be encoded.');
  return preview;
}
