import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import express from 'express';
import fs from 'node:fs';
import rateLimit from 'express-rate-limit';
import { createHash } from 'node:crypto';
import { db } from '../db/database';
import { registerFinderTrackingRoutes } from '../routes/finderTracking';
import {
  buildFinderTrackingUrl,
  FINDER_TRACKING_TTL_MS,
  hashFinderTrackingToken,
  issueFinderTrackingToken,
} from '../services/finderTrackingToken';
import { renderSendFinderTrackingLinkEmail } from '../services/email';
import { getNotificationPolicy } from '../config/notificationEvents';
import {
  NOINDEX_PAGE_PATHS,
  TOKEN_BEARING_PAGE_PATHS,
  parsePublicRoute,
  planPageRequest,
  viewForRoute,
} from '../utils/publicRoutes';

const TOKEN = 'A'.repeat(43);
const TOKEN_HASH = createHash('sha256').update(TOKEN, 'utf8').digest('hex');
const ITEM = {
  id: 'R4M-123ABC',
  item_name: 'Black backpack',
  status: 'at_agent',
  assigned_agent_id: 'private-agent-id',
  created_at: '2026-11-28T10:00:00.000Z',
  physically_verified_at: '2026-11-28T12:00:00.000Z',
  finder_tracking_expires_at: '2027-02-26T10:00:00.000Z',
  finder_tracking_token_hash: TOKEN_HASH,
  finder_email: 'private-finder@example.test',
  finder_phone: '+254700000001',
  photo_url: 'private-photo-object-key',
  location_description: 'Private exact location',
  ocr_extracted_name: 'PRIVATE OCR NAME',
} as any;

let server: any;
let baseUrl = '';
let getItemSpy: ReturnType<typeof vi.spyOn>;
let getAssignmentsSpy: ReturnType<typeof vi.spyOn>;
let getClaimsSpy: ReturnType<typeof vi.spyOn>;

async function listen(trackingRateLimiter?: any) {
  const app = express();
  // This HTTP harness always injects a process-local limiter. Some cases
  // deliberately stub NODE_ENV=production to test response headers; they must
  // not connect to the production PostgreSQL store or touch a database.
  registerFinderTrackingRoutes(app, {
    sendServerError: (_res: any, error: any) => {
      throw error;
    },
    trackingRateLimiter: trackingRateLimiter ?? rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: 20,
      standardHeaders: true,
      legacyHeaders: false,
      message: { error: 'Too many tracking attempts. Please try again later.' },
    }),
  });
  await new Promise<void>((resolve) => {
    server = app.listen(0, '127.0.0.1', () => resolve());
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
}

async function request(path: string, method = 'GET', token: string | null = TOKEN) {
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  return fetch(baseUrl + path, { method, headers, cache: 'no-store' });
}

beforeEach(() => {
  getItemSpy = vi.spyOn(db, 'getFoundItemTrackingByTokenHash').mockResolvedValue(ITEM);
  getAssignmentsSpy = vi.spyOn(db, 'getItemAssignmentHistory').mockResolvedValue([
    {
      id: 'assignment-private-id',
      new_agent_id: 'private-agent-id',
      previous_agent_id: null,
      created_at: '2026-11-28T11:00:00.000Z',
      reason: 'private admin note',
      actor_id: 'private-admin-id',
    },
  ] as any);
  getClaimsSpy = vi.spyOn(db, 'getFinderTrackingClaims').mockResolvedValue([
    {
      status: 'pending',
      created_at: '2026-11-28T12:30:00.000Z',
      agent_confirmed_at: null,
      owner_phone: '+254700000002',
      claimant_email: 'private-claimant@example.test',
      security_answers: 'private-security-answers',
    },
  ] as any);
});

afterEach(async () => {
  if (server) {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    server = null;
  }
  vi.restoreAllMocks();
});

describe('FJ-02B — private Finder tracking token', () => {
  it('mints a 256-bit URL-safe token and stores only a SHA-256 digest', () => {
    const now = new Date('2026-11-29T12:00:00.000Z');
    const issued = issueFinderTrackingToken(now);
    expect(issued.token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(issued.tokenHash).toMatch(/^[a-f0-9]{64}$/);
    expect(issued.tokenHash).toBe(createHash('sha256').update(issued.token, 'utf8').digest('hex'));
    expect(issued.expiresAt.getTime() - now.getTime()).toBe(FINDER_TRACKING_TTL_MS);
    expect(FINDER_TRACKING_TTL_MS).toBe(90 * 24 * 60 * 60 * 1000);
  });

  it('rejects malformed bearer values before hashing', () => {
    expect(hashFinderTrackingToken(null)).toBeNull();
    expect(hashFinderTrackingToken('')).toBeNull();
    expect(hashFinderTrackingToken('short')).toBeNull();
    expect(hashFinderTrackingToken('A'.repeat(44))).toBeNull();
    expect(hashFinderTrackingToken(TOKEN)).toBe(TOKEN_HASH);
  });

  it('places the credential only in the URL fragment, never path or query', () => {
    const url = new URL(buildFinderTrackingUrl(TOKEN, 'https://return4me.co.ke'));
    expect(url.origin).toBe('https://return4me.co.ke');
    expect(url.pathname).toBe('/found/track');
    expect(url.search).toBe('');
    expect(url.hash).toBe(`#${TOKEN}`);
  });

  it('requires HTTPS for the production app origin', () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('PUBLIC_APP_URL', 'http://return4me.co.ke');
    expect(() => buildFinderTrackingUrl(TOKEN)).toThrow(/HTTPS/);
    vi.unstubAllEnvs();
  });

  it('sends a private, expiring tracking link in the email template without putting the token in the subject', () => {
    const url = `https://return4me.co.ke/found/track#${TOKEN}`;
    const rendered = renderSendFinderTrackingLinkEmail(
      '<script>item</script>',
      'R4M-123ABC',
      url,
      new Date('2027-02-26T10:00:00.000Z'),
    );
    expect(rendered.subject).toContain('Private');
    expect(rendered.subject).not.toContain(TOKEN);
    expect(rendered.body).toContain(url);
    expect(rendered.body).not.toContain('<script>item</script>');
    expect(rendered.body).toContain('2027');
  });

  it('declares the tracking email as email-only and not retryable', () => {
    const policy = getNotificationPolicy('FINDER_REPORT_TRACKING_LINK');
    expect(policy).not.toBeNull();
    expect(policy?.channel).toBe('email');
    expect(policy?.priority).toBe('transactional');
    expect(policy?.retryClass).toBe('not_retryable');
    expect(policy?.recipientKind).toBe('finder');
  });
});

describe('FJ-02B — private Finder tracking HTTP boundary', () => {
  it('rejects a missing or malformed bearer token without querying item data', async () => {
    await listen();
    const response = await request('/api/finder/tracking', 'GET', null);
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({
      error: 'This private tracking link is invalid, expired, or has been revoked.',
    });
    expect(getItemSpy).not.toHaveBeenCalled();
  });

  it('returns only the Finder-safe progress projection and disables caching/referrers', async () => {
    await listen();
    const response = await request('/api/finder/tracking');
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toContain('no-store');
    expect(response.headers.get('referrer-policy')).toBe('no-referrer');
    const raw = await response.text();
    const body = JSON.parse(raw);
    expect(body.tracking).toMatchObject({
      item_reference: ITEM.id,
      item_name: ITEM.item_name,
      status_label: 'With an Agent',
    });
    expect(body.tracking.milestones.map((milestone: any) => milestone.key)).toEqual([
      'report_received',
      'agent_assigned',
      'handover',
      'owner_claim',
      'resolution',
    ]);
    for (const secret of [
      TOKEN,
      'private-finder@example.test',
      '+254700000001',
      'private-photo-object-key',
      'Private exact location',
      'PRIVATE OCR NAME',
      'private-agent-id',
      'private admin note',
      '+254700000002',
      'private-claimant@example.test',
      'private-security-answers',
    ]) {
      expect(raw).not.toContain(secret);
    }
    expect(getItemSpy).toHaveBeenCalledWith(TOKEN_HASH);
    expect(getAssignmentsSpy).toHaveBeenCalledWith(ITEM.id);
    expect(getClaimsSpy).toHaveBeenCalledWith(ITEM.id);
  });

  it('uses the same not-found response for expired, revoked or unknown links', async () => {
    getItemSpy.mockResolvedValue(null);
    await listen();
    const response = await request('/api/finder/tracking');
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({
      error: 'This private tracking link is invalid, expired, or has been revoked.',
    });
  });

  it('revokes the private link by its digest and never echoes the credential', async () => {
    const revokeSpy = vi.spyOn(db, 'revokeFoundItemTrackingByTokenHash').mockResolvedValue(true);
    await listen();
    const response = await request('/api/finder/tracking/revoke', 'POST');
    expect(response.status).toBe(200);
    const raw = await response.text();
    expect(JSON.parse(raw)).toEqual({ success: true });
    expect(raw).not.toContain(TOKEN);
    expect(revokeSpy).toHaveBeenCalledWith(TOKEN_HASH);
  });

  it('rate-limits repeated progress reads', async () => {
    await listen(rateLimit({
      windowMs: 60_000,
      limit: 2,
      standardHeaders: false,
      legacyHeaders: false,
    }));
    expect((await request('/api/finder/tracking')).status).toBe(200);
    expect((await request('/api/finder/tracking')).status).toBe(200);
    const limited = await request('/api/finder/tracking');
    expect(limited.status).toBe(429);
    expect(limited.headers.get('cache-control')).toContain('no-store');
    expect(limited.headers.get('referrer-policy')).toBe('no-referrer');
  });
});

describe('FJ-02B — tracking page credential handling', () => {
  const trackingPage = fs.readFileSync(new URL('../components/FinderTrackingView.tsx', import.meta.url), 'utf8');
  const finderForm = fs.readFileSync(new URL('../components/FinderView.tsx', import.meta.url), 'utf8');

  it('keeps the bearer token in a ref and sends it only as an Authorization header', () => {
    expect(trackingPage).toContain("window.location.hash.slice(1)");
    expect(trackingPage).toContain("useRef<string | null>(null)");
    expect(trackingPage).toContain("Authorization: `Bearer ${token}`");
    expect(trackingPage).not.toMatch(/localStorage|sessionStorage/);
    expect(trackingPage).not.toMatch(/console\.(log|error).*token/i);
  });

  it('shows the private link after report save and distinguishes provider acceptance from delivery', () => {
    expect(finderForm).toContain("trackingUrl: typeof data.trackingUrl === 'string'");
    // GROUP C v2 — the drawn success card prints the link itself (the progress
    // URL, clickable, `no-referrer`) under its own heading instead of opening a
    // separate page. Same guarantee: after the save the Finder is shown the
    // private link and can copy or email it.
    expect(finderForm).toContain('Your private progress link');
    expect(finderForm).toContain('trackingEmailStatus');
    // GROUP C v2 — the drawn note says what the provider accepted ("we are also
    // attempting to email a copy") separately from what delivery could not
    // confirm, so acceptance and delivery still cannot be read as one claim.
    expect(finderForm).toContain('We are also attempting to email a copy to the address you supplied.');
    expect(finderForm).toContain('Email delivery could not be confirmed');
    expect(finderForm).toContain('referrerPolicy="no-referrer"');
  });
});

describe('FJ-02B — public route and indexing boundary', () => {
  it('recognises the private tracking page without copying a token into route state', () => {
    const route = parsePublicRoute('/found/track');
    expect(route).toEqual({ kind: 'finderTracking' });
    expect(viewForRoute(route)).toBeNull();
    expect(JSON.stringify(route)).not.toContain(TOKEN);
  });

  it('marks the tracking page noindex and token-bearing so canonical redirects never carry credentials', () => {
    expect(NOINDEX_PAGE_PATHS).toContain('/found/track');
    expect(TOKEN_BEARING_PAGE_PATHS).toContain('/found/track');
    expect(planPageRequest('/found/track')).toEqual({
      kind: 'page',
      canonicalPath: '/found/track',
      noindex: true,
    });
  });
});
