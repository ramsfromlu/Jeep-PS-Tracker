import { randomUUID } from 'node:crypto';
import { env } from '../../config/env';
import { badRequest, notFound } from '../../lib/errors';
import { findRoute } from '../routes/route.repository';
import { findJeepney } from '../jeepneys/jeepney.repository';
import {
  countActiveByRouteIds,
  deleteFavorite,
  findJeepneyFavorite,
  findRouteFavorite,
  getActiveJeepneyIds,
  insertFavorite,
  listFavorites,
} from './favorite.repository';
import type { FavoriteCreateInput } from './favorite.schemas';

const staleCutoff = () => new Date(Date.now() - env.LOCATION_STALE_MINUTES * 60 * 1000);

export async function getFavorites(studentId: string) {
  const rows = await listFavorites(studentId);
  const routeIds = rows.map((row) => row.favorite.routeId).filter((id): id is string => Boolean(id));
  const jeepneyIds = rows
    .map((row) => row.favorite.jeepneyId)
    .filter((id): id is string => Boolean(id));

  const [routeCounts, activeJeepneys] = await Promise.all([
    countActiveByRouteIds(routeIds, staleCutoff()),
    getActiveJeepneyIds(jeepneyIds, staleCutoff()),
  ]);

  return rows.map((row) => ({
    id: row.favorite.id,
    type: row.favorite.routeId ? ('route' as const) : ('jeepney' as const),
    createdAt: row.favorite.createdAt,
    route:
      row.route && row.favorite.routeId
        ? {
            id: row.route.id,
            code: row.route.code,
            name: row.route.name,
            color: row.route.color,
            origin: row.route.origin,
            destination: row.route.destination,
            isActive: row.route.isActive,
            activeJeepneys: routeCounts.get(row.route.id) ?? 0,
            isActiveNow: (routeCounts.get(row.route.id) ?? 0) > 0,
          }
        : null,
    jeepney:
      row.jeepney && row.favorite.jeepneyId
        ? {
            id: row.jeepney.id,
            plateNo: row.jeepney.plateNo,
            bodyNo: row.jeepney.bodyNo,
            routeId: row.jeepney.routeId,
            isActive: row.jeepney.isActive,
            isOnDuty: activeJeepneys.has(row.jeepney.id),
          }
        : null,
  }));
}

export async function addFavorite(studentId: string, input: FavoriteCreateInput) {
  if (input.routeId) {
    const route = await findRoute(input.routeId);
    if (!route) throw notFound('Route not found', 'ROUTE_NOT_FOUND');
    if (!route.isActive) throw badRequest('Route is not active', 'ROUTE_INACTIVE');
    if (await findRouteFavorite(studentId, input.routeId)) return getFavorites(studentId);
  }

  if (input.jeepneyId) {
    const jeepney = await findJeepney(input.jeepneyId);
    if (!jeepney) throw notFound('Jeepney not found', 'JEEPNEY_NOT_FOUND');
    if (!jeepney.isActive) throw badRequest('Jeepney is not active', 'JEEPNEY_INACTIVE');
    if (await findJeepneyFavorite(studentId, input.jeepneyId)) return getFavorites(studentId);
  }

  await insertFavorite({
    id: randomUUID(),
    studentId,
    routeId: input.routeId ?? null,
    jeepneyId: input.jeepneyId ?? null,
  });

  return getFavorites(studentId);
}

export async function removeFavorite(studentId: string, favoriteId: string) {
  await deleteFavorite(studentId, favoriteId);
  return getFavorites(studentId);
}
