import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SocialService } from '../social';

const originalEnv = { ...process.env };

const verifiedItem = {
  id: 'TEST-SOCIAL-PROVIDER-TRANSPORT',
  category_id: 'backpack',
  verified_category_id: 'backpack',
  location_description: 'Private finder address must not be used',
  description: 'Unverified description must not be used',
  is_sensitive_document: false,
  verification_status: 'confirmed_as_reported',
  verified_found_area: 'Westlands, Nairobi',
  verified_description: 'Black backpack with a red zipper.',
  verified_name: null,
  verified_document_number: null,
  created_at: '2026-01-01T09:15:00.000Z',
  locked_total_fee: 500,
};

const providers = [
  ['telegram', () => SocialService.postToTelegram(verifiedItem as any)],
  ['facebook', () => SocialService.postToFacebook(verifiedItem as any)],
  ['twitter', () => SocialService.postToTwitter(verifiedItem as any)],
] as const;

function response(status: number, body: Record<string, unknown> = {}) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  };
}

beforeEach(() => {
  process.env.NODE_ENV = 'production';
  process.env.TELEGRAM_BOT_TOKEN = 'MY_TEST_ONLY_TELEGRAM_TOKEN';
  process.env.TELEGRAM_CHANNEL_ID = '-1001234567890';
  process.env.FACEBOOK_PAGE_ID = 'test-page-id';
  process.env.FACEBOOK_PAGE_ACCESS_TOKEN = 'MY_TEST_ONLY_FACEBOOK_PAGE_TOKEN';
  process.env.TWITTER_API_KEY = 'test-twitter-key';
  process.env.TWITTER_API_SECRET = 'MY_TEST_ONLY_TWITTER_API_SECRET';
  process.env.TWITTER_ACCESS_TOKEN = 'test-twitter-access';
  process.env.TWITTER_ACCESS_TOKEN_SECRET = 'MY_TEST_ONLY_TWITTER_ACCESS_TOKEN_SECRET';
});

afterEach(() => {
  process.env = { ...originalEnv };
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('Facebook, Telegram and X provider transport outcomes', () => {
  it.each(providers)('%s reports a confirmed provider acceptance as published', async (_name, publish) => {
    const fetchMock = vi.fn(async () => response(200, { id: 'provider-post-123', message_id: 123 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(publish()).resolves.toBe('published');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['telegram', (capture: (id: string) => void) => SocialService.postToTelegram(verifiedItem as any, undefined, undefined, capture), { result: { message_id: 123 } }, '-1001234567890:123'],
    ['facebook', (capture: (id: string) => void) => SocialService.postToFacebook(verifiedItem as any, undefined, undefined, capture), { id: 'page-post-456' }, 'page-post-456'],
    ['twitter', (capture: (id: string) => void) => SocialService.postToTwitter(verifiedItem as any, undefined, undefined, capture), { data: { id: 'tweet-789' } }, 'tweet-789'],
  ] as const)('%s returns its provider post identifier after confirmed acceptance', async (_name, publish, body, expectedId) => {
    const fetchMock = vi.fn(async () => response(200, body));
    vi.stubGlobal('fetch', fetchMock);
    const capture = vi.fn();

    await expect(publish(capture)).resolves.toBe('published');
    expect(capture).toHaveBeenCalledWith(expectedId);
  });

  it.each(providers)('%s classifies an explicit 429 response as retryable', async (_name, publish) => {
    const fetchMock = vi.fn(async () => response(429, { error: 'rate limited' }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(publish()).resolves.toBe('retryable_failure');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each(providers)('%s classifies revoked credentials (401) as permanent', async (_name, publish) => {
    const fetchMock = vi.fn(async () => response(401, { error: 'unauthorized' }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(publish()).resolves.toBe('permanent_failure');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('edits an existing Facebook post without exposing provider identifiers to the UI', async () => {
    const fetchMock = vi.fn(async () => response(200, { success: true }));
    vi.stubGlobal('fetch', fetchMock);
    await expect(SocialService.editPublishedPost('facebook', 'page-post-456', 'Revised public notice')).resolves.toBe('success');
    expect(fetchMock).toHaveBeenCalledWith(
      'https://graph.facebook.com/v18.0/page-post-456',
      expect.objectContaining({ method: 'POST' }),
    );
  });

  it('edits a Telegram caption and never falls back to the original sensitive image', async () => {
    const fetchMock = vi.fn(async (_url: RequestInfo | URL, _options?: RequestInit) => response(200, { ok: true }));
    vi.stubGlobal('fetch', fetchMock);
    await expect(SocialService.editPublishedPost('telegram', '-1001234567890:123', 'Revised notice')).resolves.toBe('success');
    expect(fetchMock.mock.calls[0][0]).toContain('/editMessageCaption');
  });

  it('does not pretend X supports in-place edits', async () => {
    const fetchMock = vi.fn(async () => response(200, {}));
    vi.stubGlobal('fetch', fetchMock);
    await expect(SocialService.editPublishedPost('twitter', 'tweet-789', 'Revised notice')).resolves.toBe('unsupported');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('takes down a Telegram post using the internal chat and message identifiers', async () => {
    const fetchMock = vi.fn(async (_url: RequestInfo | URL, _options?: RequestInit) => response(200, { ok: true, result: true }));
    vi.stubGlobal('fetch', fetchMock);
    await expect(SocialService.takedownPublishedPost('telegram', '-1001234567890:123')).resolves.toBe('success');
    expect(fetchMock.mock.calls[0][0]).toContain('/deleteMessage');
    expect(fetchMock.mock.calls[0][1]).toEqual(expect.objectContaining({ method: 'POST' }));
  });

  it('takes down an X post through the authenticated DELETE endpoint', async () => {
    const fetchMock = vi.fn(async () => response(200, { data: { deleted: true } }));
    vi.stubGlobal('fetch', fetchMock);
    await expect(SocialService.takedownPublishedPost('twitter', 'tweet-789')).resolves.toBe('success');
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.twitter.com/2/tweets/tweet-789',
      expect.objectContaining({ method: 'DELETE', headers: expect.objectContaining({ Authorization: expect.stringContaining('OAuth') }) }),
    );
  });

  it.each(providers)('%s treats a network timeout as unknown, never as a safe automatic retry', async (_name, publish) => {
    const fetchMock = vi.fn(async () => { throw new Error('simulated network timeout'); });
    vi.stubGlobal('fetch', fetchMock);

    await expect(publish()).resolves.toBe('unknown');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
