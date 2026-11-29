import { afterEach, describe, expect, it, vi } from 'vitest';
import { getDrivingRouteDistanceKm } from '../roadRouting';

const ORIGINAL_KEY = process.env.GOOGLE_ROUTES_API_KEY;

afterEach(() => {
  if (ORIGINAL_KEY === undefined) delete process.env.GOOGLE_ROUTES_API_KEY;
  else process.env.GOOGLE_ROUTES_API_KEY = ORIGINAL_KEY;
  vi.unstubAllGlobals();
});

describe('Google Routes road-distance adapter', () => {
  it('does not make an outbound request when no server-side key is configured', async () => {
    delete process.env.GOOGLE_ROUTES_API_KEY;
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const result = await getDrivingRouteDistanceKm(
      { latitude: -1.2921, longitude: 36.8219 },
      { latitude: -1.3000, longitude: 36.8300 },
    );
    expect(result).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('returns the provider driving distance in kilometres', async () => {
    process.env.GOOGLE_ROUTES_API_KEY = 'test-server-key';
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ routes: [{ distanceMeters: 12345 }] }),
    });
    vi.stubGlobal('fetch', fetchMock);
    const result = await getDrivingRouteDistanceKm(
      { latitude: -1.2921, longitude: 36.8219 },
      { latitude: -1.3000, longitude: 36.8300 },
    );
    expect(result).toBe(12.345);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, request] = fetchMock.mock.calls[0];
    expect(url).toContain('routes.googleapis.com');
    expect(request.headers['X-Goog-Api-Key']).toBe('test-server-key');
    expect(request.headers['X-Goog-FieldMask']).toContain('routes.distanceMeters');
  });

  it('returns null for failed or incomplete provider responses so the matcher can fall back safely', async () => {
    process.env.GOOGLE_ROUTES_API_KEY = 'test-server-key';
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ routes: [] }) }));
    const result = await getDrivingRouteDistanceKm(
      { latitude: -1.2921, longitude: 36.8219 },
      { latitude: -1.3000, longitude: 36.8300 },
    );
    expect(result).toBeNull();
  });
});
