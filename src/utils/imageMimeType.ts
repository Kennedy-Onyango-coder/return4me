/**
 * Browser-safe image signature detection for the Finder photo intake flow.
 *
 * Do not import the OCR provider service into browser components: that module
 * also owns server-side provider clients and Node-only APIs. Inspect the actual
 * bytes here so missing or inaccurate File.type metadata does not reject a
 * valid JPEG, PNG or WEBP image.
 */

const SUPPORTED_IMAGE_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

function decodeBase64Prefix(payload: string): Uint8Array | null {
  const clean = payload.replace(/\\s/g, '');
  if (!clean || !/^[A-Za-z0-9+/]+=*$/.test(clean) || clean.length % 4 !== 0) return null;
  try {
    const binary = globalThis.atob(clean.slice(0, 44));
    return Uint8Array.from(binary, (character) => character.charCodeAt(0));
  } catch {
    return null;
  }
}

function detectSignature(bytes: Uint8Array): string | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg';
  }
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 &&
    bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a
  ) {
    return 'image/png';
  }
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
    String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP'
  ) {
    return 'image/webp';
  }
  return null;
}

/** Return the supported MIME type established by the file's actual signature. */
export function detectSupportedImageMimeType(value: unknown): string | null {
  if (typeof value !== 'string' || !value.trim()) return null;
  const input = value.trim();
  const dataUri = input.match(/^data:([^,]*),([\\s\\S]*)$/i);
  const payload = dataUri ? dataUri[2] : input;
  if (dataUri && !/;base64(?:;|$)/i.test(dataUri[1])) return null;
  const bytes = decodeBase64Prefix(payload);
  if (!bytes) return null;
  const detected = detectSignature(bytes);
  return detected && SUPPORTED_IMAGE_MIME_TYPES.has(detected) ? detected : null;
}

/** Rebuild a data URL with a MIME label that matches its verified signature. */
export function normalizeSupportedImageDataUrl(value: string): string | null {
  const mimeType = detectSupportedImageMimeType(value);
  if (!mimeType) return null;
  const comma = value.indexOf(',');
  const payload = (comma >= 0 ? value.slice(comma + 1) : value).replace(/\\s/g, '');
  return `data:${mimeType};base64,${payload}`;
}
