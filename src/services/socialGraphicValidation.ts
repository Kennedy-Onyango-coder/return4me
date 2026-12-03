/**
 * Accepts only a complete 1200x1200 PNG produced by the Admin social-card
 * renderer. This keeps arbitrary uploads and oversized originals out of the
 * provider media path; the underlying source photo is separately privacy-gated.
 */
function crc32(bytes: Buffer): number {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export function isValidSocialGraphicDataUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const match = value.match(/^data:image\/png;base64,([A-Za-z0-9+/]+={0,2})$/);
  if (!match) return false;
  let bytes: Buffer;
  try {
    bytes = Buffer.from(match[1], 'base64');
  } catch {
    return false;
  }
  if (bytes.length < 57 || bytes.length > 4 * 1024 * 1024) return false;
  if (!bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return false;
  let offset = 8;
  let sawHeader = false;
  let sawData = false;
  let sawEnd = false;
  while (offset + 12 <= bytes.length) {
    const length = bytes.readUInt32BE(offset);
    const chunkEnd = offset + 12 + length;
    if (chunkEnd > bytes.length) return false;
    const type = bytes.toString('ascii', offset + 4, offset + 8);
    const chunkData = bytes.subarray(offset + 4, offset + 8 + length);
    if (crc32(chunkData) !== bytes.readUInt32BE(offset + 8 + length)) return false;
    if (!sawHeader) {
      if (type !== 'IHDR' || length !== 13) return false;
      if (bytes.readUInt32BE(offset + 8) !== 1200 || bytes.readUInt32BE(offset + 12) !== 1200) return false;
      sawHeader = true;
    } else if (type === 'IDAT') {
      sawData = true;
    } else if (type === 'IEND') {
      if (length !== 0 || !sawData) return false;
      sawEnd = true;
      offset = chunkEnd;
      break;
    }
    offset = chunkEnd;
  }
  return sawHeader && sawData && sawEnd && offset === bytes.length;
}
