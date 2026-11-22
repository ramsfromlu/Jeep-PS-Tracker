import { and, count, eq, gte, inArray, isNull, ne } from 'drizzle-orm';
import { db } from '../../db/client';
import {
  drivers,
  latestLocations,
  routeStops,
  routeSubscriptions,
  routes,
  stopAlerts,
  stops,
  users,
} from '../../db/schema';

export async function listStudentStopAlerts(studentId: string) {
  return db
    .select({
      alert: stopAlerts,
      stop: stops,
      route: routes,
    })
    .from(stopAlerts)
    .innerJoin(stops, and(eq(stopAlerts.stopId, stops.id), isNull(stops.deletedAt)))
    .innerJoin(routes, eq(stopAlerts.routeId, routes.id))
    .where(eq(stopAlerts.studentId, studentId))
    .orderBy(routes.name, stops.name);
}

export async function findStopInRoute(routeId: string, stopId: string) {
  const [row] = await db
    .select({ stopId: routeStops.stopId })
    .from(routeStops)
    .innerJoin(stops, and(eq(routeStops.stopId, stops.id), isNull(stops.deletedAt)))
    .where(
      and(
        eq(routeStops.routeId, routeId),
        eq(routeStops.stopId, stopId),
        eq(stops.isActive, true),
      ),
    )
    .limit(1);
  return row ?? null;
}

export async function upsertStopAlert(input: {
  id: string;
  studentId: string;
  routeId: string;
  stopId: string;
  radiusMeters: number;
}) {
  await db
    .insert(stopAlerts)
    .values(input)
    .onDuplicateKeyUpdate({
      set: { radiusMeters: input.radiusMeters },
    });
}

export async function deleteStopAlert(studentId: string, alertId: string) {
  await db
    .delete(stopAlerts)
    .where(and(eq(stopAlerts.id, alertId), eq(stopAlerts.studentId, studentId)));
}

export async function deleteStopAlertsForStop(stopId: string) {
  await db.delete(stopAlerts).where(eq(stopAlerts.stopId, stopId));
}

export async function listStopAlertsForRoute(routeId: string) {
  return db
    .select({
      id: stopAlerts.id,
      studentId: stopAlerts.studentId,
      radiusMeters: stopAlerts.radiusMeters,
      lastNotifiedAt: stopAlerts.lastNotifiedAt,
      stopId: stopAlerts.stopId,
      stopName: stops.name,
      stopLat: stops.lat,
      stopLng: stops.lng,
    })
    .from(stopAlerts)
    .innerJoin(stops, and(eq(stopAlerts.stopId, stops.id), isNull(stops.deletedAt)))
    .innerJoin(users, eq(stopAlerts.studentId, users.id))
    .where(
      and(
        eq(stopAlerts.routeId, routeId),
        eq(users.isActive, true),
        eq(stops.isActive, true),
      ),
    );
}

export async function markStopAlertNotified(alertId: string, at = new Date()) {
  await db.update(stopAlerts).set({ lastNotifiedAt: at }).where(eq(stopAlerts.id, alertId));
}

export async function listStudentRouteSubscriptions(studentId: string) {
  return db
    .select({ subscription: routeSubscriptions, route: routes })
    .from(routeSubscriptions)
    .innerJoin(routes, eq(routeSubscriptions.routeId, routes.id))
    .where(eq(routeSubscriptions.studentId, studentId))
    .orderBy(routes.name);
}

export async function upsertRouteSubscription(input: {
  id: string;
  studentId: string;
  routeId: string;
  notifyOnDuty: boolean;
}) {
  await db
    .insert(routeSubscriptions)
    .values(input)
    .onDuplicateKeyUpdate({ set: { notifyOnDuty: input.notifyOnDuty } });
}

export async function deleteRouteSubscription(studentId: string, routeId: string) {
  await db
    .delete(routeSubscriptions)
    .where(
      and(eq(routeSubscriptions.studentId, studentId), eq(routeSubscriptions.routeId, routeId)),
    );
}

export async function listSubscriberIdsForRoute(routeId: string): Promise<string[]> {
  const rows = await db
    .select({ userId: routeSubscriptions.studentId })
    .from(routeSubscriptions)
    .innerJoin(users, eq(routeSubscriptions.studentId, users.id))
    .where(
      and(
        eq(routeSubscriptions.routeId, routeId),
        eq(routeSubscriptions.notifyOnDuty, true),
        eq(users.isActive, true),
      ),
    );
  return rows.map((row) => row.userId);
}

export async function countActiveJeepneysByRoute(
  routeIds: string[],
  cutoff: Date,
): Promise<Map<string, number>> {
  if (routeIds.length === 0) return new Map();
  const rows = await db
    .select({ routeId: latestLocations.routeId, total: count() })
    .from(latestLocations)
    .innerJoin(drivers, eq(latestLocations.driverId, drivers.id))
    .where(
      and(
        inArray(latestLocations.routeId, routeIds),
        ne(drivers.status, 'offline'),
        gte(latestLocations.updatedAt, cutoff),
      ),
    )
    .groupBy(latestLocations.routeId);

  return new Map(rows.filter((row) => row.routeId).map((row) => [row.routeId!, Number(row.total)]));
}
