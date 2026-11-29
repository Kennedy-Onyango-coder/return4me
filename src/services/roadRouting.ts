/**
 * Optional road-network distance adapter for Agent dispatch.
 *
 * Uses one Google Routes computeRouteMatrix request for a bounded set of nearby
 * hubs. No key is required for application operation: the matcher falls back
 * to deterministic Haversine ranking when routing is unavailable. Server-only.
 */
export interface RoutePoint {
  latitude: number;
  longitude: number;
}

export async function getDrivingRouteDistancesKm(
  origin: RoutePoint,
  destinations: RoutePoint[],
): Promise<Array<number | null>> {
  const unavailable = () => destinations.map(() => null);
  const apiKey = String(process.env.GOOGLE_ROUTES_API_KEY ?? '').trim();
  if (!apiKey || destinations.length === 0) return unavailable();

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 2500);
  try {
    const response = await fetch('https://routes.googleapis.com/distanceMatrix/v2:computeRouteMatrix', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': apiKey,
        'X-Goog-FieldMask': 'originIndex,destinationIndex,distanceMeters,status',
      },
      body: JSON.stringify({
        origins: [{ waypoint: { location: { latLng: { latitude: origin.latitude, longitude: origin.longitude } } } }],
        destinations: destinations.map(point => ({
          waypoint: { location: { latLng: { latitude: point.latitude, longitude: point.longitude } } },
        })),
        travelMode: 'DRIVE',
        routingPreference: 'TRAFFIC_AWARE',
      }),
      signal: controller.signal,
    });
    if (!response.ok) return unavailable();
    const payload = await response.json() as Array<{
      destinationIndex?: number;
      distanceMeters?: number;
      status?: { code?: number };
    }>;
    if (!Array.isArray(payload)) return unavailable();

    const distances = unavailable();
    for (const element of payload) {
      const index = element.destinationIndex;
      if (typeof index !== 'number' || index < 0 || index >= destinations.length) continue;
      const successful = element.status?.code === undefined || element.status.code === 0;
      const metres = element.distanceMeters;
      if (successful && typeof metres === 'number' && Number.isFinite(metres) && metres >= 0) {
        distances[index] = metres / 1000;
      }
    }
    return distances;
  } catch {
    return unavailable();
  } finally {
    clearTimeout(timeout);
  }
}
