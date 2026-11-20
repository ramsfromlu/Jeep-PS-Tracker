import { and, asc, desc, eq, gte, lt, ne, sql } from 'drizzle-orm';
import { db } from '../../db/client';
import {
  drivers,
  jeepneys,
  latestLocations,
  locationHistory,
  routes,
  trips,
  users,
} from '../../db/schema';
import { haversineKm } from '../../lib/geo';
import { shouldStoreHistory } from '../../lib/location-rules';
import { env } from '../../config/env';

export interface LiveRow {
  jeepneyId: string;
  driverId: string;
  driverUserId: string;
  driverName: string;
  driverStatus: typeof drivers.$inferSelect.status;
  seatAvailability: number | null;
  lastSeenAt: Date | null;
  routeId: string | null;
  routeCode: string | null;
  routeName: string | null;
  routeColor: string | null;
  plateNo: string;
  bodyNo: string | null;
  capacity: number;
  lat: number;
  lng: number;
  speed: number | null;
  heading: number | null;
  accuracy: number | null;
  recordedAt: Date;
  updatedAt: Date;
}

const liveSelection = {
  jeepneyId: latestLocations.jeepneyId,
  driverId: latestLocations.driverId,
  driverUserId: users.id,
  driverName: users.displayName,
  driverStatus: drivers.status,
  seatAvailability: drivers.seatAvailability,
  lastSeenAt: drivers.lastSeenAt,
  routeId: latestLocations.routeId,
  routeCode: routes.code,
  routeName: routes.name,
  routeColor: routes.color,
  plateNo: jeepneys.plateNo,
  bodyNo: jeepneys.bodyNo,
  capacity: jeepneys.capacity,
  lat: latestLocations.lat,
  lng: latestLocations.lng,
  speed: latestLocations.speed,
  heading: latestLocations.heading,
  accuracy: latestLocations.accuracy,
  recordedAt: latestLocations.recordedAt,
  updatedAt: latestLocations.updatedAt,
};

export async function listLiveRows(routeId: string | null, cutoff: Date): Promise<LiveRow[]> {
  const conditions = [ne(drivers.status, 'offline'), gte(latestLocations.updatedAt, cutoff)];
  if (routeId) conditions.push(eq(latestLocations.routeId, routeId));

  return db
    .select(liveSelection)
    .from(latestLocations)
    .innerJoin(drivers, eq(latestLocations.driverId, drivers.id))
    .innerJoin(users, eq(drivers.userId, users.id))
    .innerJoin(jeepneys, eq(latestLocations.jeepneyId, jeepneys.id))
    .leftJoin(routes, eq(latestLocations.routeId, routes.id))
    .where(and(...conditions))
    .orderBy(asc(jeepneys.plateNo));
}

export async function findLiveRow(jeepneyId: string): Promise<LiveRow | null> {
  const [row] = await db
    .select(liveSelection)
    .from(latestLocations)
    .innerJoin(drivers, eq(latestLocations.driverId, drivers.id))
    .innerJoin(users, eq(drivers.userId, users.id))
    .innerJoin(jeepneys, eq(latestLocations.jeepneyId, jeepneys.id))
    .leftJoin(routes, eq(latestLocations.routeId, routes.id))
    .where(eq(latestLocations.jeepneyId, jeepneyId))
    .limit(1);
  return row ?? null;
}

export async function findLatestRaw(jeepneyId: string) {
  const [row] = await db
    .select()
    .from(latestLocations)
    .where(eq(latestLocations.jeepneyId, jeepneyId))
    .limit(1);
  return row ?? null;
}

export interface StorePointInput {
  jeepneyId: string;
  driverId: string;
  routeId: string | null;
  lat: number;
  lng: number;
  speed: number | null;
  heading: number | null;
  accuracy: number | null;
  recordedAt: Date;
}

/**
 * Locks the latest row, rejects a concurrent older write, upserts the hot row, appends
 * throttled history and advances the driver's trip stats — all in one transaction.
 */
export async function storeAcceptedPoint(
  input: StorePointInput,
): Promise<{ stored: boolean; latest: typeof latestLocations.$inferSelect | null }> {
  return db.transaction(async (tx) => {
    const [locked] = await tx
      .select()
      .from(latestLocations)
      .where(eq(latestLocations.jeepneyId, input.jeepneyId))
      .for('update')
      .limit(1);

    if (locked && input.recordedAt.getTime() <= locked.recordedAt.getTime()) {
      return { stored: false, latest: locked };
    }

    const [lastHistory] = await tx
      .select()
      .from(locationHistory)
      .where(eq(locationHistory.jeepneyId, input.jeepneyId))
      .orderBy(desc(locationHistory.recordedAt))
      .limit(1);

    const values = {
      jeepneyId: input.jeepneyId,
      driverId: input.driverId,
      routeId: input.routeId,
      lat: input.lat,
      lng: input.lng,
      speed: input.speed,
      heading: input.heading,
      accuracy: input.accuracy,
      recordedAt: input.recordedAt,
    };
    const latestValues = { ...values, updatedAt: new Date() };

    await tx
      .insert(latestLocations)
      .values(latestValues)
      .onDuplicateKeyUpdate({ set: latestValues });

    if (
      shouldStoreHistory(
        lastHistory
          ? {
              lat: lastHistory.lat,
              lng: lastHistory.lng,
              recordedAt: lastHistory.recordedAt,
            }
          : null,
        { lat: input.lat, lng: input.lng, recordedAt: input.recordedAt },
        env.LOCATION_HISTORY_MIN_INTERVAL_SECONDS * 1000,
      )
    ) {
      await tx.insert(locationHistory).values(values);
    }

    await tx
      .update(drivers)
      .set({ lastSeenAt: input.recordedAt })
      .where(eq(drivers.id, input.driverId));

    const [activeTrip] = await tx
      .select()
      .from(trips)
      .where(and(eq(trips.driverId, input.driverId), eq(trips.status, 'active')))
      .orderBy(desc(trips.startedAt))
      .limit(1);

    if (activeTrip) {
      let deltaKm = 0;
      if (locked) {
        const gapSeconds = (input.recordedAt.getTime() - locked.recordedAt.getTime()) / 1000;
        const candidate = haversineKm(
          { lat: locked.lat, lng: locked.lng },
          { lat: input.lat, lng: input.lng },
        );
        if (gapSeconds > 0 && gapSeconds <= 300 && candidate >= 0.005 && candidate <= 2) {
          deltaKm = candidate;
        }
      }

      await tx
        .update(trips)
        .set({
          distanceKm: sql`${trips.distanceKm} + ${deltaKm}`,
          pointCount: sql`${trips.pointCount} + 1`,
        })
        .where(eq(trips.id, activeTrip.id));
    }

    const [latest] = await tx
      .select()
      .from(latestLocations)
      .where(eq(latestLocations.jeepneyId, input.jeepneyId))
      .limit(1);

    return { stored: true, latest: latest ?? null };
  });
}

export async function getRecentHistory(jeepneyId: string, limit = 8) {
  const rows = await db
    .select()
    .from(locationHistory)
    .where(eq(locationHistory.jeepneyId, jeepneyId))
    .orderBy(desc(locationHistory.recordedAt))
    .limit(limit);
  return rows.reverse();
}

export async function getHistory(input: {
  jeepneyId: string;
  from?: Date;
  to?: Date;
  limit: number;
}) {
  const conditions = [eq(locationHistory.jeepneyId, input.jeepneyId)];
  if (input.from) conditions.push(gte(locationHistory.recordedAt, input.from));
  if (input.to) conditions.push(lt(locationHistory.recordedAt, input.to));

  return db
    .select()
    .from(locationHistory)
    .where(and(...conditions))
    .orderBy(desc(locationHistory.recordedAt))
    .limit(input.limit);
}

export async function deleteHistoryBefore(cutoff: Date, batchSize = 5000): Promise<void> {
  for (let i = 0; i < 20; i += 1) {
    const result = await db.delete(locationHistory).where(lt(locationHistory.recordedAt, cutoff)).limit(batchSize);
    // mysql2 result exposes affectedRows; drizzle may return a tuple. Normalise defensively.
    const affected = Array.isArray(result)
      ? Number((result[0] as { affectedRows?: number }).affectedRows ?? 0)
      : Number((result as { affectedRows?: number }).affectedRows ?? 0);
    if (affected < batchSize) break;
  }
}
