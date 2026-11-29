/**
 * Optional road-network distance adapter for agent dispatch.
 *
 * Uses Google Routes when a server-side key is configured. No key is required
 * for the platform to operate: the matcher falls back to its deterministic
 * Haversine shortlist when routing is unavailable. Never called by the browser.
 */
export interface RoutePoint {
  latitude: number;
  longitude: number;
}

export async function getDrivingRouteDistanceKm(
  origin: RoutePoint,
  destination: RoutePoint,
): Promise<number | null> {
  const apiKey = String(process.env.GOOGLE_ROUTES_API_KEY ?? '').trim();
  if (!apiKey) return null;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 2500);
  try {
    const response = await fetch('https://routes.googleapis.com/directions/v2:computeRoutes', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': apiKey,
        'X-Goog-FieldMask': 'routes.distanceMeters,routes.duration',
      },
      body: JSON.stringify({
        origin: { location: { latLng: { latitude: origin.latitude, longitude: origin.longitude } } },
        destination: { location: { latLng: { latitude: destination.latitude, longitude: destination.longitude } } },
        travelMode: 'DRIVE',
        routingPreference: 'TRAFFIC_AWARE',
        computeAlternativeRoutes: false,
      }),
      signal: controller.signal,
    });
    if (!response.ok) return null;
    const payload = await response.json() as { routes?: Array<{ distanceMeters?: number }> };
    const metres = payload.routes?.[0]?.distanceMeters;
    return typeof metres === 'number' && Number.isFinite(metres) && metres >= 0
      ? metres / 1000
      : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}
