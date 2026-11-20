import { and, count, eq, gte, inArray, ne } from 'drizzle-orm';
import { db } from '../../db/client';
import {
  drivers,
  favorites,
  jeepneys,
  latestLocations,
  routes,
} from '../../db/schema';

export async function listFavorites(studentId: string) {
  return db
    .select({
      favorite: favorites,
      route: routes,
      jeepney: jeepneys,
    })
    .from(favorites)
    .leftJoin(routes, eq(favorites.routeId, routes.id))
    .leftJoin(jeepneys, eq(favorites.jeepneyId, jeepneys.id))
    .where(eq(favorites.studentId, studentId))
    .orderBy(favorites.createdAt);
}

export async function findRouteFavorite(studentId: string, routeId: string) {
  const [row] = await db
    .select()
    .from(favorites)
    .where(and(eq(favorites.studentId, studentId), eq(favorites.routeId, routeId)))
    .limit(1);
  return row ?? null;
}

export async function findJeepneyFavorite(studentId: string, jeepneyId: string) {
  const [row] = await db
    .select()
    .from(favorites)
    .where(and(eq(favorites.studentId, studentId), eq(favorites.jeepneyId, jeepneyId)))
    .limit(1);
  return row ?? null;
}

export async function insertFavorite(values: typeof favorites.$inferInsert) {
  await db
    .insert(favorites)
    .values(values)
    .onDuplicateKeyUpdate({ set: { createdAt: new Date() } });
}

export async function deleteFavorite(studentId: string, favoriteId: string) {
  await db
    .delete(favorites)
    .where(and(eq(favorites.id, favoriteId), eq(favorites.studentId, studentId)));
}

export async function countActiveByRouteIds(routeIds: string[], cutoff: Date) {
  if (routeIds.length === 0) return new Map<string, number>();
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

export async function getActiveJeepneyIds(jeepneyIds: string[], cutoff: Date) {
  if (jeepneyIds.length === 0) return new Set<string>();
  const rows = await db
    .select({ jeepneyId: latestLocations.jeepneyId })
    .from(latestLocations)
    .innerJoin(drivers, eq(latestLocations.driverId, drivers.id))
    .where(
      and(
        inArray(latestLocations.jeepneyId, jeepneyIds),
        ne(drivers.status, 'offline'),
        gte(latestLocations.updatedAt, cutoff),
      ),
    );
  return new Set(rows.map((row) => row.jeepneyId));
}
