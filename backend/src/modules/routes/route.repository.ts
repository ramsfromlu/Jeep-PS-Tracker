import { randomUUID } from 'node:crypto';
import { asc, eq } from 'drizzle-orm';
import { db } from '../../db/client';
import { routeStops, routes, stops } from '../../db/schema';

export interface RouteStopRow {
  route: typeof routes.$inferSelect;
  stop: typeof stops.$inferSelect | null;
  sequence: number | null;
}

export async function listRouteRows(options: { activeOnly?: boolean } = {}) {
  return db
    .select({
      route: routes,
      stop: stops,
      sequence: routeStops.sequence,
    })
    .from(routes)
    .leftJoin(routeStops, eq(routeStops.routeId, routes.id))
    .leftJoin(stops, eq(routeStops.stopId, stops.id))
    .where(options.activeOnly ? eq(routes.isActive, true) : undefined)
    .orderBy(asc(routes.name), asc(routeStops.sequence));
}

export async function findRouteRows(routeId: string): Promise<RouteStopRow[]> {
  return db
    .select({ route: routes, stop: stops, sequence: routeStops.sequence })
    .from(routes)
    .leftJoin(routeStops, eq(routeStops.routeId, routes.id))
    .leftJoin(stops, eq(routeStops.stopId, stops.id))
    .where(eq(routes.id, routeId))
    .orderBy(asc(routeStops.sequence));
}

export async function findRoute(routeId: string) {
  const [route] = await db.select().from(routes).where(eq(routes.id, routeId)).limit(1);
  return route ?? null;
}

export async function findRouteByCode(code: string) {
  const [route] = await db
    .select()
    .from(routes)
    .where(eq(routes.code, code.trim().toUpperCase()))
    .limit(1);
  return route ?? null;
}

export async function insertRoute(values: typeof routes.$inferInsert) {
  await db.insert(routes).values(values);
  return findRoute(values.id);
}

export async function updateRouteRow(
  routeId: string,
  patch: Partial<typeof routes.$inferInsert>,
) {
  if (Object.keys(patch).length === 0) return findRoute(routeId);
  await db.update(routes).set(patch).where(eq(routes.id, routeId));
  return findRoute(routeId);
}

export async function replaceRouteStops(
  routeId: string,
  items: { stopId: string; sequence: number }[],
) {
  await db.transaction(async (tx) => {
    await tx.delete(routeStops).where(eq(routeStops.routeId, routeId));
    if (items.length > 0) {
      await tx.insert(routeStops).values(
        items.map((item) => ({
          id: randomUUID(),
          routeId,
          stopId: item.stopId,
          sequence: item.sequence,
        })),
      );
    }
  });
}

export async function getRouteStops(routeId: string) {
  return db
    .select({
      id: stops.id,
      name: stops.name,
      lat: stops.lat,
      lng: stops.lng,
      isActive: stops.isActive,
      sequence: routeStops.sequence,
    })
    .from(routeStops)
    .innerJoin(stops, eq(routeStops.stopId, stops.id))
    .where(eq(routeStops.routeId, routeId))
    .orderBy(asc(routeStops.sequence));
}

export async function countRouteStops(routeId: string) {
  const rows = await db.select().from(routeStops).where(eq(routeStops.routeId, routeId));
  return rows.length;
}
