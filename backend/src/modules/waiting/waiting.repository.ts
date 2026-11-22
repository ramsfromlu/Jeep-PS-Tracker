import { and, count, eq, gt, isNull, sql } from 'drizzle-orm';
import { db } from '../../db/client';
import { routes, stops, users, waitingRequests } from '../../db/schema';

export async function createWaitingRequest(values: {
  id: string;
  studentId: string;
  routeId: string;
  stopId: string;
  expiresAt: Date;
}) {
  await db.insert(waitingRequests).values(values);
}

export async function findActiveWaitingRequest(studentId: string) {
  const [row] = await db
    .select()
    .from(waitingRequests)
    .where(
      and(
        eq(waitingRequests.studentId, studentId),
        isNull(waitingRequests.cancelledAt),
        gt(waitingRequests.expiresAt, new Date()),
      ),
    )
    .limit(1);
  return row ?? null;
}

export async function cancelWaitingRequest(studentId: string, requestId: string) {
  await db
    .update(waitingRequests)
    .set({ cancelledAt: new Date() })
    .where(
      and(eq(waitingRequests.id, requestId), eq(waitingRequests.studentId, studentId)),
    );
}

export async function expireStaleRequests() {
  await db
    .update(waitingRequests)
    .set({ cancelledAt: new Date() })
    .where(
      and(isNull(waitingRequests.cancelledAt), sql`${waitingRequests.expiresAt} <= NOW(3)`),
    );
}

export async function countWaitingByStop(routeId: string, stopId: string) {
  const [row] = await db
    .select({ total: count() })
    .from(waitingRequests)
    .where(
      and(
        eq(waitingRequests.routeId, routeId),
        eq(waitingRequests.stopId, stopId),
        isNull(waitingRequests.cancelledAt),
        gt(waitingRequests.expiresAt, new Date()),
      ),
    );
  return Number(row?.total ?? 0);
}

export async function listWaitingCountsByRoute(routeId: string) {
  return db
    .select({
      stopId: waitingRequests.stopId,
      stopName: stops.name,
      count: count(),
    })
    .from(waitingRequests)
    .innerJoin(stops, eq(waitingRequests.stopId, stops.id))
    .where(
      and(
        eq(waitingRequests.routeId, routeId),
        isNull(waitingRequests.cancelledAt),
        isNull(stops.deletedAt),
        gt(waitingRequests.expiresAt, new Date()),
      ),
    )
    .groupBy(waitingRequests.stopId, stops.name);
}

export async function listWaitingCountsAll() {
  return db
    .select({
      routeId: waitingRequests.routeId,
      routeName: routes.name,
      stopId: waitingRequests.stopId,
      stopName: stops.name,
      count: count(),
    })
    .from(waitingRequests)
    .innerJoin(routes, eq(waitingRequests.routeId, routes.id))
    .innerJoin(stops, eq(waitingRequests.stopId, stops.id))
    .where(
      and(
        isNull(waitingRequests.cancelledAt),
        isNull(stops.deletedAt),
        gt(waitingRequests.expiresAt, new Date()),
      ),
    )
    .groupBy(waitingRequests.routeId, routes.name, waitingRequests.stopId, stops.name);
}
