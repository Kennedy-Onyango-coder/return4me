/**
 * Validates a Finder-confirmed document identifier before it is hashed.
 *
 * Document numbers are identifiers, not numbers: preserve leading zeroes,
 * letters, spaces and ordinary punctuation exactly as supplied after the
 * caller's existing trim. Reject only overlong values and ASCII control
 * characters. Explicit code-point checks avoid regex escaping ambiguity.
 */
export function isValidConfirmedDocumentNumber(value: string): boolean {
  if (typeof value !== 'string' || value.length > 120) return false;
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    if (code <= 0x1f || code === 0x7f) return false;
  }
  return true;
}
