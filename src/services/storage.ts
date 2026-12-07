import { S3Client, PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import crypto from 'crypto';
import { optimizeImageBuffer } from './imageOptimization';

// Configuration variables
const endpoint = process.env.STORAGE_ENDPOINT;
const bucket = process.env.STORAGE_BUCKET;
const accessKeyId = process.env.STORAGE_KEY;
const secretAccessKey = process.env.STORAGE_SECRET;

// Lazy-loaded S3 client reference
let s3Client: S3Client | null = null;

export function getS3Client(): S3Client {
  if (!s3Client) {
    if (!endpoint || !bucket || !accessKeyId || !secretAccessKey) {
      throw new Error(
        'Missing storage configuration. Please configure STORAGE_ENDPOINT, STORAGE_BUCKET, STORAGE_KEY, and STORAGE_SECRET in your environment.'
      );
    }

    // Determine region from S3 endpoint (or fallback to standard us-east-1)
    let region = 'us-east-1';
    try {
      const match = endpoint.match(/s3\.([a-z0-9-]+)\.backblazeb2\.com/);
      if (match && match[1]) {
        region = match[1];
      } else {
        const matchGeneric = endpoint.match(/s3\.([a-z0-9-]+)\./);
        if (matchGeneric && matchGeneric[1]) {
          region = matchGeneric[1];
        }
      }
    } catch (e) {
      // fallback
    }

    s3Client = new S3Client({
      endpoint,
      region,
      credentials: {
        accessKeyId,
        secretAccessKey,
      },
      forcePathStyle: true, // Often critical for S3-compatible endpoints like Backblaze B2
    });
  }
  return s3Client;
}

/**
 * Uploads a base64 encoded photo/file to the S3-compatible bucket
 * @param base64Data Data-URL or raw base64 string
 * @param prefix Directory prefix (e.g. "photos", "id-proofs")
 * @returns The public access URL for the uploaded file
 */
export async function uploadBase64Image(base64Data: string, prefix: string): Promise<string> {
  if (!base64Data) {
    throw new Error('Base64 content is required for storage upload');
  }

  let cleanBase64 = base64Data;
  let declaredMime: string | null = null;

  // Accept only a bounded, canonical base64 payload. Reject malformed data
  // URLs and declared-MIME/magic-byte disagreement before allocating the
  // decoded buffer.
  if (/^data:/i.test(base64Data)) {
    const match = base64Data.match(/^data:(image\/(?:jpeg|png|gif|webp));base64,([A-Za-z0-9+/]*={0,2})$/i);
    if (!match) throw new Error('Invalid image data URL.');
    declaredMime = match[1].toLowerCase();
    cleanBase64 = match[2];
  }

  if (!cleanBase64 || !/^[A-Za-z0-9+/]*={0,2}$/.test(cleanBase64) || cleanBase64.length % 4 === 1) {
    throw new Error('Invalid base64 image data.');
  }
  const padding = cleanBase64.endsWith('==') ? 2 : cleanBase64.endsWith('=') ? 1 : 0;
  const estimatedBytes = Math.floor(cleanBase64.length * 3 / 4) - padding;
  if (estimatedBytes > 8 * 1024 * 1024) {
    throw new Error('Image size exceeds the 8MB limit.');
  }
  if (estimatedBytes < 4) throw new Error('Invalid or empty file.');

  const buffer = Buffer.from(cleanBase64, 'base64');
  if (buffer.length !== estimatedBytes) throw new Error('Invalid base64 image data.');
  if (buffer.length > 8 * 1024 * 1024) throw new Error('Image size exceeds the 8MB limit.');
  if (buffer.length < 4) throw new Error('Invalid or empty file.');

  // Verify magic bytes
  const hex = buffer.subarray(0, 4).toString('hex').toUpperCase();
  let verifiedMime = '';

  if (hex.startsWith('FFD8FF')) {
    verifiedMime = 'image/jpeg';
  } else if (buffer.length >= 8 && buffer.subarray(0, 8).toString('hex').toUpperCase() === '89504E470D0A1A0A') {
    verifiedMime = 'image/png';
  } else if (buffer.length >= 6 && ['GIF87A', 'GIF89A'].includes(buffer.subarray(0, 6).toString('ascii'))) {
    verifiedMime = 'image/gif';
  } else if (hex === '52494646') {
    if (buffer.length >= 12 && buffer.subarray(8, 12).toString('ascii') === 'WEBP') {
      verifiedMime = 'image/webp';
    }
  }

  if (!verifiedMime) {
    throw new Error('Unsupported file type. Please upload a JPG, PNG, GIF, or WEBP image only.');
  }
  if (declaredMime && declaredMime !== verifiedMime) {
    throw new Error('Declared image type does not match the uploaded file contents.');
  }

  // Every stored upload is normalized to WebP in one server-side choke point.
  // The optimizer uses a higher-resolution, higher-quality profile for identity
  // evidence so small document text remains legible; ordinary photos receive a
  // more aggressive size/quality profile for mobile delivery.
  const optimizedBuffer = await optimizeImageBuffer(buffer, prefix);
  const filename = `${Date.now()}-${crypto.randomUUID()}.webp`;
  const key = `${prefix}/${filename}`;

  // Fallback to data URI if storage is not configured (e.g. in development/preview environments).
  // SECURITY/PRODUCTION-SAFETY: every other misconfigured-external-dependency
  // path in this codebase (database.ts's mock-DB fallback, payments.ts's
  // simulated STK-push/payout, auth.ts's OTP bypass) throws fatally when
  // NODE_ENV==='production' rather than silently degrading — this fallback
  // was the one exception. Left as-is, a production deploy with missing/
  // misconfigured STORAGE_* env vars would silently embed the raw base64
  // photo (including sensitive-document photos) directly as a data: URI in
  // the items table instead of a bucket key, bloating every row, defeating
  // the presigned-URL access model the rest of the app assumes, and — since
  // that data URI would then flow through the same public-serving paths as
  // a real storage key — potentially exposing full unmasked document photos
  // wherever photo_url is read back. Matches the established fail-closed
  // pattern: still a dev/preview convenience, never a silent production one.
  if (!endpoint || !bucket || !accessKeyId || !secretAccessKey) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error(
        'FATAL: STORAGE_ENDPOINT/STORAGE_BUCKET/STORAGE_KEY/STORAGE_SECRET are missing in production. Refusing to fall back to embedding raw file data in the database.'
      );
    }
    console.warn(
      `[STORAGE SERVICE] S3 storage configuration is missing (non-production only). Falling back to data URI for file: ${key}`
    );
    return `data:image/webp;base64,${optimizedBuffer.toString('base64')}`;
  }

  const client = getS3Client();
  const command = new PutObjectCommand({
    Bucket: bucket,
    Key: key,
    Body: optimizedBuffer,
    ContentType: 'image/webp',
    CacheControl: 'private, max-age=3600',
  });

  await client.send(command);

  return key;
}

/**
 * Generates a presigned, expiring URL for a given S3 object key.
 * Valid for exactly 1 hour.
 * @param objectKey The raw object key stored in the database
 */
export async function getSignedPhotoUrl(objectKey: string): Promise<string> {
  if (!objectKey) return '';
  
  // If the objectKey is already a data URI (sandbox fallback) or full HTTP URL, return as is.
  if (objectKey.startsWith('data:') || objectKey.startsWith('http://') || objectKey.startsWith('https://')) {
    return objectKey;
  }

  // If S3 storage is not configured, we cannot generate presigned URLs, so we return the key.
  if (!endpoint || !bucket || !accessKeyId || !secretAccessKey) {
    return objectKey;
  }

  try {
    const client = getS3Client();
    const command = new GetObjectCommand({
      Bucket: bucket,
      Key: objectKey,
    });
    // Securely sign the request to expire in 3600 seconds (1 hour)
    return await getSignedUrl(client as any, command as any, { expiresIn: 3600 });
  } catch (err) {
    // A guessed endpoint/bucket/key URL is not proof that the object is
    // publicly readable. Backblaze buckets are commonly private, so returning
    // that URL creates a browser-visible broken image. Preserve the opaque key:
    // public DTOs can withhold it and owner-only views can fall back safely.
    console.error(`[STORAGE SERVICE] S3 presigning failed for key: ${objectKey}. Keeping the private key unavailable to browsers.`, err);
    return objectKey;
  }
}
