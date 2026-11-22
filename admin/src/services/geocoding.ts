export interface GeocodeResult {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
}

interface NominatimResult {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
  name?: string;
  address?: Record<string, string>;
}

const cache = new Map<string, GeocodeResult[]>();

function baseUrl(): string {
  const env = (import.meta as { env?: Record<string, string | undefined> }).env;
  const configured = env?.VITE_GEOCODER_URL?.trim();
  return (configured && configured.length > 0 ? configured : 'https://nominatim.openstreetmap.org').replace(
    /\/$/,
    '',
  );
}

export function buildSearchUrl(query: string, viewbox?: [number, number, number, number]): string {
  const params = new URLSearchParams({
    format: 'jsonv2',
    q: query,
    countrycodes: 'ph',
    limit: '5',
    addressdetails: '1',
  });
  if (viewbox) {
    params.set('viewbox', viewbox.join(','));
    params.set('bounded', '0');
  }
  return `${baseUrl()}/search?${params.toString()}`;
}

export function parseNominatimResults(raw: unknown): GeocodeResult[] {
  if (!Array.isArray(raw)) return [];
  const results: GeocodeResult[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const entry = item as Partial<NominatimResult>;
    const lat = Number(entry.lat);
    const lng = Number(entry.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
    if (lat < -90 || lat > 90 || lng < -180 || lng > 180) continue;
    const name = (entry.name ?? entry.display_name?.split(',')[0] ?? 'Unknown place').trim();
    const address = (entry.display_name ?? '').trim();
    results.push({
      id: String(entry.place_id ?? `${lat},${lng}`),
      name,
      address,
      lat,
      lng,
    });
  }
  return results;
}

export async function searchPlaces(
  query: string,
  options: { signal?: AbortSignal; viewbox?: [number, number, number, number] } = {},
): Promise<GeocodeResult[]> {
  const trimmed = query.trim();
  if (trimmed.length < 3) return [];
  const cacheKey = `${trimmed.toLowerCase()}|${options.viewbox?.join(',') ?? ''}`;
  const cached = cache.get(cacheKey);
  if (cached) return cached;

  const response = await fetch(buildSearchUrl(trimmed, options.viewbox), {
    signal: options.signal,
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) {
    throw new Error(`Geocoding request failed (${response.status})`);
  }
  const data = (await response.json()) as unknown;
  const results = parseNominatimResults(data);
  cache.set(cacheKey, results);
  return results;
}
