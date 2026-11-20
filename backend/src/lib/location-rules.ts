import { haversineMeters, type Coordinates } from './geo';

export interface TimedPoint extends Coordinates {
  recordedAt: Date;
}

const MAX_CLOCK_SKEW_MS = 2 * 60 * 1000;
const MIN_IMPLAUSIBLE_GAP_SECONDS = 5;
const MAX_IMPLAUSIBLE_SPEED_KMH = 180;
const MAX_JUMP_WITHOUT_TIME_METERS = 2_000;

/**
 * Phone clocks drift. A point timestamped more than two minutes away from server time is
 * replaced by server time, so history ordering stays meaningful.
 */
export function clampRecordedAt(
  recordedAt: Date | undefined,
  now: Date = new Date(),
  maxSkewMs = MAX_CLOCK_SKEW_MS,
): Date {
  if (!recordedAt || Number.isNaN(recordedAt.getTime())) return now;
  if (Math.abs(now.getTime() - recordedAt.getTime()) > maxSkewMs) return now;
  return recordedAt;
}

export function isOutOfOrder(candidate: TimedPoint, latestRecordedAt: Date | null): boolean {
  if (!latestRecordedAt) return false;
  return candidate.recordedAt.getTime() <= latestRecordedAt.getTime();
}

/**
 * Reject impossible teleports while still allowing legitimate gaps (tunnel, no signal):
 *  - same/near-same time with > 2 km movement,
 *  - implied speed above 180 km/h over at least 5 seconds.
 */
export function isImplausibleJump(
  previous: TimedPoint,
  next: TimedPoint,
  maxSpeedKmh = MAX_IMPLAUSIBLE_SPEED_KMH,
): boolean {
  const gapSeconds = (next.recordedAt.getTime() - previous.recordedAt.getTime()) / 1000;
  const distanceMeters = haversineMeters(previous, next);

  if (gapSeconds < MIN_IMPLAUSIBLE_GAP_SECONDS) {
    return distanceMeters > MAX_JUMP_WITHOUT_TIME_METERS;
  }

  const impliedSpeedKmh = (distanceMeters / gapSeconds) * 3.6;
  return impliedSpeedKmh > maxSpeedKmh;
}

export function shouldStoreHistory(
  previous: TimedPoint | null,
  next: TimedPoint,
  minIntervalMs = 5_000,
  minDistanceMeters = 5,
): boolean {
  if (!previous) return true;
  const elapsedMs = next.recordedAt.getTime() - previous.recordedAt.getTime();
  if (elapsedMs >= minIntervalMs) return true;
  return haversineMeters(previous, next) >= minDistanceMeters;
}

export function isAccuracyAcceptable(accuracy: number | null | undefined): boolean {
  return accuracy == null || accuracy <= 100;
}
