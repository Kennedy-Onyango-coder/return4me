import { afterEach, describe, expect, it, vi } from 'vitest';
import { getAuthenticatedCustomerId } from '../customerSessionApi';

describe('getAuthenticatedCustomerId', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('returns only the customer id from the cookie-authenticated session endpoint', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ customer: { id: 'CUS-SESSION-123', phone: '+254700000000' } }),
    });
    vi.stubGlobal('fetch', fetchMock);

    await expect(getAuthenticatedCustomerId()).resolves.toBe('CUS-SESSION-123');
    expect(fetchMock).toHaveBeenCalledWith('/api/customer/me', { credentials: 'same-origin' });
  });

  it('fails closed for unauthenticated, malformed or unavailable responses', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, json: async () => ({}) }));
    await expect(getAuthenticatedCustomerId()).resolves.toBeNull();

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ customer: {} }) }));
    await expect(getAuthenticatedCustomerId()).resolves.toBeNull();

    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    await expect(getAuthenticatedCustomerId()).resolves.toBeNull();
  });
});
