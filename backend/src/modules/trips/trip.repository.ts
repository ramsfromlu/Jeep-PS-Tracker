import { and, asc, count, desc, eq, gte, inArray, isNotNull, lte, sql } from 'drizzle-orm';
import { db } from '../../db/client';
import { drivers, jeepneys, routes, trips, users } from '../../db/schema';

export async function insertTrip(values: typeof trips.$inferInsert) {
  await db.insert(trips).values(values);
  const [trip] = await db.select().from(trips).where(eq(trips.id, values.id)).limit(1);
  return trip ?? null;
}

export async function addTripProgress(tripId: string, distanceKm: number) {
  await db
    .update(trips)
    .set({
      distanceKm: sql`${trips.distanceKm} + ${distanceKm}`,
      pointCount: sql`${trips.pointCount} + 1`,
    })
    .where(eq(trips.id, tripId));
}

export async function listDriverTrips(driverId: string, offset: number, limit: number) {
  const where = eq(trips.driverId, driverId);
  const [totals] = await db.select({ total: count() }).from(trips).where(where);
  const items = await db
    .select({
      trip: trips,
      route: routes,
      jeepney: jeepneys,
    })
    .from(trips)
    .leftJoin(routes, eq(trips.routeId, routes.id))
    .leftJoin(jeepneys, eq(trips.jeepneyId, jeepneys.id))
    .where(where)
    .orderBy(desc(trips.startedAt))
    .limit(limit)
    .offset(offset);

  return { items, total: Number(totals?.total ?? 0) };
}

export async function listAdminTrips(filter: {
  routeId?: string;
  from?: Date;
  to?: Date;
  status?: 'active' | 'completed';
  offset: number;
  limit: number;
}) {
  const conditions = [];
  if (filter.routeId) conditions.push(eq(trips.routeId, filter.routeId));
  if (filter.from) conditions.push(gte(trips.startedAt, filter.from));
  if (filter.to) conditions.push(lte(trips.startedAt, filter.to));
  if (filter.status) conditions.push(eq(trips.status, filter.status));
  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const [totals] = await db.select({ total: count() }).from(trips).where(where);
  const items = await db
    .select({
      trip: trips,
      route: routes,
      jeepney: jeepneys,
      driverId: drivers.id,
      driverName: users.displayName,
    })
    .from(trips)
    .leftJoin(routes, eq(trips.routeId, routes.id))
    .leftJoin(jeepneys, eq(trips.jeepneyId, jeepneys.id))
    .innerJoin(drivers, eq(trips.driverId, drivers.id))
    .innerJoin(users, eq(drivers.userId, users.id))
    .where(where)
    .orderBy(desc(trips.startedAt))
    .limit(filter.limit)
    .offset(filter.offset);

  return { items, total: Number(totals?.total ?? 0) };
}

export interface RouteTripStat {
  routeId: string;
  tripCount: number;
  avgDurationMinutes: number | null;
  avgDistanceKm: number | null;
  lastTripAt: Date | null;
}

export async function getRouteTripStats(routeIds?: string[]): Promise<RouteTripStat[]> {
  const conditions = [
    eq(trips.status, 'completed'),
    isNotNull(trips.endedAt),
    gte(trips.startedAt, new Date(Date.now() - 60 * 24 * 60 * 60 * 1000)),
  ];
  if (routeIds && routeIds.length > 0) conditions.push(inArray(trips.routeId, routeIds));

  const rows = await db
    .select({
      routeId: trips.routeId,
      tripCount: count(),
      avgSeconds: sql<number>`AVG(TIMESTAMPDIFF(SECOND, ${trips.startedAt}, ${trips.endedAt}))`,
      avgDistanceKm: sql<number>`AVG(${trips.distanceKm})`,
      lastTripAt: sql<Date>`MAX(${trips.startedAt})`,
    })
    .from(trips)
    .where(and(...conditions))
    .groupBy(trips.routeId);

  return rows
    .filter((row): row is typeof row & { routeId: string } => Boolean(row.routeId))
    .map((row) => ({
      routeId: row.routeId,
      tripCount: Number(row.tripCount),
      avgDurationMinutes:
        row.avgSeconds == null ? null : Math.round((Number(row.avgSeconds) / 60) * 10) / 10,
      avgDistanceKm: row.avgDistanceKm == null ? null : Math.round(Number(row.avgDistanceKm) * 100) / 100,
      lastTripAt: row.lastTripAt ? new Date(row.lastTripAt) : null,
    }));
}

export async function listActiveTrips() {
  return db
    .select({ trip: trips, driver: drivers, jeepney: jeepneys })
    .from(trips)
    .innerJoin(drivers, eq(trips.driverId, drivers.id))
    .innerJoin(jeepneys, eq(trips.jeepneyId, jeepneys.id))
    .where(eq(trips.status, 'active'))
    .orderBy(asc(trips.startedAt));
}
