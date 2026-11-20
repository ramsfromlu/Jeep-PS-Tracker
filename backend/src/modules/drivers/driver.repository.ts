import { and, count, desc, eq, ne, or, sql } from 'drizzle-orm';
import { db } from '../../db/client';
import { conversations, drivers, jeepneys, messages, routes, trips, users } from '../../db/schema';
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
