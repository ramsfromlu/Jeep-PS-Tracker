import { clamp, haversineKm, type Coordinates } from './geo';

export interface SpeedPoint extends Coordinates {
  recordedAt: Date;
  speed?: number | null;
}

export interface EtaResult {
  distanceKm: number;
  etaMinutes: number;
  speedKmh: number;
  method: 'recent_average' | 'reported_speed' | 'default';
}

const MIN_SPEED_KMH = 8;
const MAX_SPEED_KMH = 40;

/**
 * Moving average speed from recent history points. Segments with long gaps are ignored
 * because they usually reflect a lost signal, not continuous travel.
 */
export function computeRecentSpeedKmh(
  points: SpeedPoint[],
  fallbackSpeedKmh = 18,
): { speedKmh: number; method: EtaResult['method'] } {
  if (points.length >= 2) {
    let distanceKm = 0;
    let seconds = 0;

    for (let i = 1; i < points.length; i += 1) {
      const prev = points[i - 1];
      const current = points[i];
      if (!prev || !current) continue;
      const gapSeconds = (current.recordedAt.getTime() - prev.recordedAt.getTime()) / 1000;
      if (gapSeconds <= 0 || gapSeconds > 120) continue;
      distanceKm += haversineKm(prev, current);
      seconds += gapSeconds;
    }

    if (seconds >= 10 && distanceKm > 0.02) {
      const speed = (distanceKm / seconds) * 3600;
      return { speedKmh: clamp(speed, MIN_SPEED_KMH, MAX_SPEED_KMH), method: 'recent_average' };
    }
  }

  const newest = points[points.length - 1];
  if (newest?.speed != null && Number.isFinite(newest.speed) && newest.speed > 2) {
    return { speedKmh: clamp(newest.speed, MIN_SPEED_KMH, MAX_SPEED_KMH), method: 'reported_speed' };
  }

  return { speedKmh: fallbackSpeedKmh, method: 'default' };
}

/**
 * Explainable ETA for jeepneys that may deviate from a fixed line. Uses straight-line
 * distance and a moving speed, plus a one-minute dwell allowance for short hops.
 */
export function estimateEta(
  distanceKm: number,
  speedKmh: number,
  options: {
    dwellMinutes?: number;
    minEtaMinutes?: number;
    method?: EtaResult['method'];
  } = {},
): EtaResult {
  const safeDistance = Math.max(0, distanceKm);
  const safeSpeed = clamp(
    Number.isFinite(speedKmh) && speedKmh > 0 ? speedKmh : 18,
    MIN_SPEED_KMH,
    MAX_SPEED_KMH,
  );
  const dwell = options.dwellMinutes ?? (safeDistance > 0.05 ? 1 : 0);
  const rawMinutes = (safeDistance / safeSpeed) * 60 + dwell;
  const etaMinutes = Math.max(options.minEtaMinutes ?? 0, Math.ceil(rawMinutes));

  return {
    distanceKm: Math.round(safeDistance * 100) / 100,
    etaMinutes,
    speedKmh: Math.round(safeSpeed * 10) / 10,
    method: options.method ?? 'recent_average',
  };
}

export function formatEtaMinutes(minutes: number): string {
  if (minutes <= 0) return 'Now';
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest === 0 ? `${hours} hr` : `${hours} hr ${rest} min`;
}
