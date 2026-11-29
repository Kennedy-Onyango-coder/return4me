import { createHash, randomBytes } from 'node:crypto';

export const FINDER_TRACKING_TOKEN_BYTES = 32;
export const FINDER_TRACKING_TTL_MS = 90 * 24 * 60 * 60 * 1000;
const FINDER_TRACKING_TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

/**
 * Mints a 256-bit bearer credential. Only tokenHash is persisted; the raw
 * token is returned once to the report response/email and never logged.
 */
export function issueFinderTrackingToken(now: Date = new Date()): {
  token: string;
  tokenHash: string;
  expiresAt: Date;
} {
  const token = randomBytes(FINDER_TRACKING_TOKEN_BYTES).toString('base64url');
  return {
    token,
    tokenHash: createHash('sha256').update(token, 'utf8').digest('hex'),
    expiresAt: new Date(now.getTime() + FINDER_TRACKING_TTL_MS),
  };
}

/** Reject malformed bearer values before hashing or querying the database. */
export function hashFinderTrackingToken(token: unknown): string | null {
  if (typeof token !== 'string' || !FINDER_TRACKING_TOKEN_PATTERN.test(token)) return null;
  return createHash('sha256').update(token, 'utf8').digest('hex');
}

/**
 * Public app origin is deployment configuration, never request-derived.
 * Local environments use the Vite/Express origin; production defaults to the
 * canonical Return4me domain if PUBLIC_APP_URL was not explicitly configured.
 */
export function getPublicAppBaseUrl(): string {
  const configured = String(process.env.PUBLIC_APP_URL || '').trim();
  const fallback = process.env.NODE_ENV === 'production'
    ? 'https://return4me.co.ke'
    : 'http://localhost:3000';
  const parsed = new URL(configured || fallback);
  if (process.env.NODE_ENV === 'production' && parsed.protocol !== 'https:') {
    throw new Error('PUBLIC_APP_URL must use HTTPS in production.');
  }
  return parsed.origin;
}

/** The token lives in the URL fragment, never in the path or query string. */
export function buildFinderTrackingUrl(token: string, baseUrl = getPublicAppBaseUrl()): string {
  if (!FINDER_TRACKING_TOKEN_PATTERN.test(token)) throw new Error('Invalid Finder tracking token.');
  const url = new URL('/found/track', baseUrl);
  url.hash = token;
  return url.toString();
}
