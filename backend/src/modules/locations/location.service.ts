import { env } from '../../config/env';
import { badRequest, forbidden, notFound } from '../../lib/errors';
import { haversineKm } from '../../lib/geo';
import { clampRecordedAt, isImplausibleJump, isOutOfOrder } from '../../lib/location-rules';
import { computeRecentSpeedKmh, estimateEta, type EtaResult } from '../../lib/eta';
import { logger } from '../../lib/logger';
import { broadcastLocation, type LocationBroadcast } from '../../realtime/events';
import { evaluateStopAlerts, type LocationAlertInput } from '../alerts/alert.service';
import { findDriverByUserId } from '../drivers/driver.repository';
import type { DriverWithDetailsRow } from '../drivers/driver.mapper';
import { findStop } from '../stops/stop.repository';
import { getRoute } from '../routes/route.service';
import { getRouteTripStats } from '../trips/trip.repository';
import type { LocationPointInput } from './location.schemas';
import {
  deleteHistoryBefore,
  findLatestRaw,
  getHistory,
  getRecentHistory,
  listLiveRows,
  storeAcceptedPoint,
  type LiveRow,
} from './location.repository';

export interface LiveJeepneyDto {
  jeepneyId: string;
  plateNo: string;
  bodyNo: string | null;
  capacity: number;
  driverId: string;
  driverUserId: string;
  driverName: string;
  driverStatus: LiveRow['driverStatus'];
  seatAvailability: number | null;
  routeId: string | null;
  routeCode: string | null;
  routeName: string | null;
  routeColor: string | null;
  lat: number;
  lng: number;
  speed: number | null;
  heading: number | null;
  accuracy: number | null;
  recordedAt: Date;
  lastSeenAt: Date | null;
  ageSeconds: number;
  isStale: boolean;
}

export interface LiveJeepneyWithEta extends LiveJeepneyDto {
  distanceKm: number;
  eta: EtaResult;
}

const staleCutoff = () => new Date(Date.now() - env.LOCATION_STALE_MINUTES * 60 * 1000);

function toLiveDto(row: LiveRow, now = Date.now()): LiveJeepneyDto {
  const ageSeconds = Math.max(0, Math.round((now - row.updatedAt.getTime()) / 1000));
  return {
    jeepneyId: row.jeepneyId,
    plateNo: row.plateNo,
    bodyNo: row.bodyNo,
    capacity: row.capacity,
    driverId: row.driverId,
    driverUserId: row.driverUserId,
    driverName: row.driverName,
    driverStatus: row.driverStatus,
    seatAvailability: row.seatAvailability,
    routeId: row.routeId,
    routeCode: row.routeCode,
    routeName: row.routeName,
    routeColor: row.routeColor,
    lat: row.lat,
    lng: row.lng,
    speed: row.speed,
    heading: row.heading,
    accuracy: row.accuracy,
    recordedAt: row.recordedAt,
    lastSeenAt: row.lastSeenAt,
    ageSeconds,
    isStale: ageSeconds > 60,
  };
}

export async function getLiveLocations(routeId?: string): Promise<LiveJeepneyDto[]> {
  const rows = await listLiveRows(routeId ?? null, staleCutoff());
  const now = Date.now();
  return rows.map((row) => toLiveDto(row, now));
}

async function withEta(
  rows: LiveRow[],
  target: { lat: number; lng: number },
): Promise<LiveJeepneyWithEta[]> {
  const now = Date.now();
  return Promise.all(
    rows.map(async (row) => {
      const history = await getRecentHistory(row.jeepneyId, 8);
      const { speedKmh, method } = computeRecentSpeedKmh(
        history.map((point) => ({
          lat: point.lat,
          lng: point.lng,
          recordedAt: point.recordedAt,
          speed: point.speed,
        })),
        env.DEFAULT_SPEED_KMH,
      );
      const distanceKm = haversineKm({ lat: row.lat, lng: row.lng }, target);
      return {
        ...toLiveDto(row, now),
        distanceKm: Math.round(distanceKm * 100) / 100,
        eta: estimateEta(distanceKm, speedKmh, { method }),
      };
    }),
  );
}

export async function getNearest(input: {
  lat: number;
  lng: number;
  routeId?: string;
  stopId?: string;
  limit?: number;
}): Promise<{
  target: { lat: number; lng: number; stopId?: string; stopName?: string };
  items: LiveJeepneyWithEta[];
}> {
  let target = { lat: input.lat, lng: input.lng };
  let stopName: string | undefined;

  if (input.stopId) {
    const stop = await findStop(input.stopId);
    if (!stop || !stop.isActive) throw notFound('Stop not found', 'STOP_NOT_FOUND');
    target = { lat: stop.lat, lng: stop.lng };
    stopName = stop.name;
  }

  const rows = await listLiveRows(input.routeId ?? null, staleCutoff());
  const withEtaRows = await withEta(rows, target);
  withEtaRows.sort((a, b) => a.distanceKm - b.distanceKm);

  return {
    target: { ...target, ...(input.stopId ? { stopId: input.stopId } : {}), ...(stopName ? { stopName } : {}) },
    items: withEtaRows.slice(0, input.limit ?? 5),
  };
}

export async function getRouteLive(routeId: string, stopId?: string) {
  const route = await getRoute(routeId, { includeInactiveStops: false });
  const rows = await listLiveRows(routeId, staleCutoff());

  let stop: { lat: number; lng: number; name: string } | null = null;
  if (stopId) {
    const matched = route.stops.find((item) => item.id === stopId);
    if (!matched) throw badRequest('Stop does not belong to this route', 'STOP_NOT_IN_ROUTE');
    stop = { lat: matched.lat, lng: matched.lng, name: matched.name };
  }

  const jeepneys = stop ? await withEta(rows, stop) : rows.map((row) => toLiveDto(row));
  const stats = await getRouteTripStats([routeId]);

  return {
    route,
    jeepneys,
    selectedStop: stop ? { ...stop, id: stopId } : null,
    typicalTrip: stats[0] ?? null,
    serverTime: new Date(),
  };
}

interface IngestInternalResult {
  accepted: boolean;
  reason?: 'duplicate' | 'implausible' | 'stale';
  location: LocationBroadcast | null;
  alert: LocationAlertInput | null;
}

function onDutyDriver(row: DriverWithDetailsRow | null, userId: string): DriverWithDetailsRow {
  if (!row) throw forbidden('Driver profile not found', 'DRIVER_PROFILE_MISSING');
  if (!row.driver.isApproved) {
    throw forbidden('Driver account is not approved yet', 'DRIVER_NOT_APPROVED');
  }
  if (row.driver.status === 'offline') {
    throw forbidden('Go on duty before sharing location', 'DRIVER_OFF_DUTY');
  }
  if (!row.jeepney || !row.jeepney.isActive) {
    throw badRequest('No active jeepney assigned to this driver', 'JEEPNEY_REQUIRED');
  }
  if (!row.jeepney.routeId) {
    throw badRequest('Assigned jeepney has no route', 'ROUTE_REQUIRED');
  }
  if (!row.driver.jeepneyId) {
    throw badRequest('No jeepney assigned to this driver', 'JEEPNEY_REQUIRED');
  }
  if (row.driver.userId !== userId) throw forbidden();
  return row;
}

async function ingestForDriver(
  row: DriverWithDetailsRow,
  input: LocationPointInput,
): Promise<IngestInternalResult> {
  if (input.jeepneyId && input.jeepneyId !== row.driver.jeepneyId) {
    throw forbidden('Location is for a different jeepney', 'JEEPNEY_MISMATCH');
  }

  const now = new Date();
  const recordedAt = clampRecordedAt(input.recordedAt, now);
  const jeepneyId = row.driver.jeepneyId!;
  const routeId = row.jeepney?.routeId ?? row.route?.id ?? null;

  const latest = await findLatestRaw(jeepneyId);
  if (latest) {
    if (isOutOfOrder({ lat: input.lat, lng: input.lng, recordedAt }, latest.recordedAt)) {
      return { accepted: false, reason: 'duplicate', location: null, alert: null };
    }
    if (
      isImplausibleJump(
        { lat: latest.lat, lng: latest.lng, recordedAt: latest.recordedAt },
        { lat: input.lat, lng: input.lng, recordedAt },
      )
    ) {
      logger.warn(
        { driverId: row.driver.id, jeepneyId, from: latest.recordedAt, to: recordedAt },
        'Rejected implausible location jump',
      );
      return { accepted: false, reason: 'implausible', location: null, alert: null };
    }
  }

  const stored = await storeAcceptedPoint({
    jeepneyId,
    driverId: row.driver.id,
    routeId,
    lat: input.lat,
    lng: input.lng,
    speed: input.speed ?? null,
    heading: input.heading ?? null,
    accuracy: input.accuracy ?? null,
    recordedAt,
  });

  if (!stored.stored || !stored.latest) {
    return { accepted: false, reason: 'stale', location: null, alert: null };
  }

  const location: LocationBroadcast = {
    jeepneyId,
    driverId: row.driver.id,
    routeId,
    lat: stored.latest.lat,
    lng: stored.latest.lng,
    speed: stored.latest.speed,
    heading: stored.latest.heading,
    accuracy: stored.latest.accuracy,
    recordedAt: stored.latest.recordedAt,
    receivedAt: now,
  };

  return {
    accepted: true,
    location,
    alert: routeId
      ? {
          routeId,
          jeepneyId,
          plateNo: row.jeepney?.plateNo ?? '',
          routeName: row.route?.name ?? '',
          lat: location.lat,
          lng: location.lng,
          driverStatus: row.driver.status,
        }
      : null,
  };
}

export async function ingestPoint(userId: string, input: LocationPointInput) {
  const row = onDutyDriver(await findDriverByUserId(userId), userId);
  const result = await ingestForDriver(row, input);

  if (result.accepted && result.location) {
    broadcastLocation(result.location);
    if (result.alert) {
      void evaluateStopAlerts(result.alert).catch((error) =>
        logger.warn({ err: error }, 'Stop alert evaluation failed'),
      );
    }
  }

  return {
    accepted: result.accepted,
    ...(result.reason ? { reason: result.reason } : {}),
    ...(result.location ? { location: result.location } : {}),
  };
}

export async function ingestBatch(userId: string, points: LocationPointInput[]) {
  const row = onDutyDriver(await findDriverByUserId(userId), userId);
  let accepted = 0;
  let duplicate = 0;
  let implausible = 0;
  let stale = 0;
  let last: IngestInternalResult | null = null;

  for (const point of points) {
    const result = await ingestForDriver(row, point);
    if (result.accepted) {
      accepted += 1;
      last = result;
    } else if (result.reason === 'duplicate') {
      duplicate += 1;
    } else if (result.reason === 'implausible') {
      implausible += 1;
    } else {
      stale += 1;
    }
  }

  if (last?.location) {
    broadcastLocation(last.location);
    if (last.alert) {
      void evaluateStopAlerts(last.alert).catch((error) =>
        logger.warn({ err: error }, 'Stop alert evaluation failed'),
      );
    }
  }

  return {
    accepted,
    skipped: duplicate + implausible + stale,
    reasons: { duplicate, implausible, stale },
    ...(last?.location ? { location: last.location } : {}),
  };
}

export async function historyFor(
  viewer: { userId: string; role: 'student' | 'driver' | 'admin' },
  input: { jeepneyId: string; from?: Date; to?: Date; limit?: number },
) {
  if (viewer.role === 'student') {
    throw forbidden('Location history is only available to drivers and admins', 'HISTORY_FORBIDDEN');
  }

  if (viewer.role === 'driver') {
    const row = await findDriverByUserId(viewer.userId);
    if (!row || row.driver.jeepneyId !== input.jeepneyId) {
      throw forbidden('You can only view history for your assigned jeepney', 'HISTORY_FORBIDDEN');
    }
  }

  return getHistory({
    jeepneyId: input.jeepneyId,
    from: input.from,
    to: input.to,
    limit: input.limit ?? 300,
  });
}

export async function cleanupHistory(retentionDays = env.LOCATION_HISTORY_RETENTION_DAYS) {
  const cutoff = new Date(Date.now() - retentionDays * 24 * 60 * 60 * 1000);
  await deleteHistoryBefore(cutoff);
  logger.info({ cutoff, retentionDays }, 'Location history cleanup complete');
  return { cutoff, retentionDays };
}
