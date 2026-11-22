import { and, count, desc, eq, gte, lt, ne, or, sql } from 'drizzle-orm';
import { db } from '../../db/client';
import { conversations, driverRatings, drivers, jeepneys, messages, routes, trips, users } from '../../db/schema';
import type { DriverWithDetailsRow } from './driver.mapper';

const detailSelection = {
  driver: drivers,
  user: users,
  jeepney: jeepneys,
  route: routes,
};

export async function findDriverByUserId(userId: string): Promise<DriverWithDetailsRow | null> {
  const [row] = await db
    .select(detailSelection)
    .from(drivers)
    .innerJoin(users, eq(drivers.userId, users.id))
    .leftJoin(jeepneys, eq(drivers.jeepneyId, jeepneys.id))
    .leftJoin(routes, eq(jeepneys.routeId, routes.id))
    .where(eq(drivers.userId, userId))
    .limit(1);

  return row ?? null;
}

export async function findDriverById(driverId: string): Promise<DriverWithDetailsRow | null> {
  const [row] = await db
    .select(detailSelection)
    .from(drivers)
    .innerJoin(users, eq(drivers.userId, users.id))
    .leftJoin(jeepneys, eq(drivers.jeepneyId, jeepneys.id))
    .leftJoin(routes, eq(jeepneys.routeId, routes.id))
    .where(eq(drivers.id, driverId))
    .limit(1);

  return row ?? null;
}

export async function listDrivers(filter: { approval?: 'pending' | 'approved' | 'all' }) {
  const conditions = [];
  if (filter.approval === 'pending') conditions.push(eq(drivers.isApproved, false));
  if (filter.approval === 'approved') conditions.push(eq(drivers.isApproved, true));

  return db
    .select(detailSelection)
    .from(drivers)
    .innerJoin(users, eq(drivers.userId, users.id))
    .leftJoin(jeepneys, eq(drivers.jeepneyId, jeepneys.id))
    .leftJoin(routes, eq(jeepneys.routeId, routes.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(drivers.createdAt));
}

export async function updateDriver(
  driverId: string,
  patch: Partial<typeof drivers.$inferInsert>,
) {
  if (Object.keys(patch).length === 0) return;
  await db.update(drivers).set(patch).where(eq(drivers.id, driverId));
}

export async function findActiveTrip(driverId: string) {
  const [trip] = await db
    .select()
    .from(trips)
    .where(and(eq(trips.driverId, driverId), eq(trips.status, 'active')))
    .orderBy(desc(trips.startedAt))
    .limit(1);
  return trip ?? null;
}

export async function closeActiveTrips(driverId: string, endedAt = new Date()) {
  await db
    .update(trips)
    .set({ status: 'completed', endedAt })
    .where(and(eq(trips.driverId, driverId), eq(trips.status, 'active')));
}

export async function getUnreadMessageCount(userId: string): Promise<number> {
  const [driver] = await db
    .select({ id: drivers.id })
    .from(drivers)
    .where(eq(drivers.userId, userId))
    .limit(1);

  const membership = driver
    ? or(eq(conversations.studentId, userId), eq(conversations.driverId, driver.id))
    : eq(conversations.studentId, userId);

  const [row] = await db
    .select({ total: count() })
    .from(messages)
    .innerJoin(conversations, eq(messages.conversationId, conversations.id))
    .where(and(ne(messages.senderId, userId), ne(messages.status, 'read'), membership));

  return Number(row?.total ?? 0);
}

/** Drivers on duty whose last accepted point is older than the cutoff. */
export async function findStaleOnDutyDrivers(cutoff: Date) {
  return db
    .select(detailSelection)
    .from(drivers)
    .innerJoin(users, eq(drivers.userId, users.id))
    .leftJoin(jeepneys, eq(drivers.jeepneyId, jeepneys.id))
    .leftJoin(routes, eq(jeepneys.routeId, routes.id))
    .where(
      and(
        sql`${drivers.status} <> 'offline'`,
        sql`COALESCE(${drivers.lastSeenAt}, ${drivers.dutyStartedAt}, ${drivers.createdAt}) < ${cutoff}`,
      ),
    );
}

export async function listActiveDriversForRoute(routeId: string) {
  return db
    .select(detailSelection)
    .from(drivers)
    .innerJoin(users, eq(drivers.userId, users.id))
    .innerJoin(jeepneys, eq(drivers.jeepneyId, jeepneys.id))
    .leftJoin(routes, eq(jeepneys.routeId, routes.id))
    .where(and(eq(jeepneys.routeId, routeId), sql`${drivers.status} <> 'offline'`));
}

export async function getDriverDaySummary(
  driverId: string,
  start: Date,
  end: Date,
  now = new Date(),
) {
  const dayTrips = await db
    .select({
      id: trips.id,
      status: trips.status,
      startedAt: trips.startedAt,
      endedAt: trips.endedAt,
      distanceKm: trips.distanceKm,
      routeId: trips.routeId,
      routeName: routes.name,
      routeCode: routes.code,
    })
    .from(trips)
    .leftJoin(routes, eq(trips.routeId, routes.id))
    .where(and(eq(trips.driverId, driverId), gte(trips.startedAt, start), lt(trips.startedAt, end)))
    .orderBy(desc(trips.startedAt));

  const ratingRows = await db
    .select({ rating: driverRatings.rating, total: count() })
    .from(driverRatings)
    .where(
      and(
        eq(driverRatings.driverId, driverId),
        gte(driverRatings.createdAt, start),
        lt(driverRatings.createdAt, end),
      ),
    )
    .groupBy(driverRatings.rating);

  const up = Number(ratingRows.find((row) => row.rating === 'up')?.total ?? 0);
  const down = Number(ratingRows.find((row) => row.rating === 'down')?.total ?? 0);

  let distanceKm = 0;
  let activeMinutes = 0;
  const routeCounts = new Map<string, { routeId: string; routeCode: string | null; routeName: string | null; trips: number }>();

  for (const trip of dayTrips) {
    distanceKm += Number(trip.distanceKm ?? 0);
    const tripEnd = trip.endedAt ?? (trip.status === 'active' ? now : trip.startedAt);
    activeMinutes += Math.max(0, (tripEnd.getTime() - trip.startedAt.getTime()) / 60000);
    const key = trip.routeId ?? 'unknown';
    const entry = routeCounts.get(key) ?? {
      routeId: key,
      routeCode: trip.routeCode,
      routeName: trip.routeName,
      trips: 0,
    };
    entry.trips += 1;
    routeCounts.set(key, entry);
  }

  return {
    date: start.toISOString().slice(0, 10),
    trips: dayTrips.length,
    completedTrips: dayTrips.filter((trip) => trip.status === 'completed').length,
    activeTrips: dayTrips.filter((trip) => trip.status === 'active').length,
    distanceKm: Math.round(distanceKm * 100) / 100,
    activeMinutes: Math.round(activeMinutes),
    ratings: { up, down, total: up + down },
    routes: [...routeCounts.values()].sort((a, b) => b.trips - a.trips),
  };
}
