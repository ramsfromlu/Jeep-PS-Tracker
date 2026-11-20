import { randomUUID } from 'node:crypto';
import { badRequest, conflict, notFound } from '../../lib/errors';
import { findStopsByIds } from '../stops/stop.repository';
import { toRouteDto, toStopDto, type RouteDto } from './route.mapper';
import {
  findRoute,
  findRouteByCode,
  findRouteRows,
  insertRoute,
  listRouteRows,
  replaceRouteStops,
  updateRouteRow,
  type RouteStopRow,
} from './route.repository';
import type { RouteCreateInput, RouteStopsInput, RouteUpdateInput } from './route.schemas';

function buildRoutes(rows: RouteStopRow[], includeInactiveStops: boolean): RouteDto[] {
  const byId = new Map<string, RouteDto>();

  for (const row of rows) {
    let dto = byId.get(row.route.id);
    if (!dto) {
      dto = { ...toRouteDto(row.route, []), stops: [] };
      byId.set(row.route.id, dto);
    }

    if (row.stop && (includeInactiveStops || row.stop.isActive)) {
      dto.stops.push(toStopDto(row.stop, row.sequence ?? undefined));
    }
  }

  return [...byId.values()];
}

export async function listRoutes(options: {
  activeOnly?: boolean;
  includeInactiveStops?: boolean;
}): Promise<RouteDto[]> {
  const rows = await listRouteRows({ activeOnly: options.activeOnly });
  return buildRoutes(rows, options.includeInactiveStops ?? false);
}

export async function getRoute(
  routeId: string,
  options: { includeInactiveStops?: boolean } = {},
): Promise<RouteDto> {
  const route = await findRoute(routeId);
  if (!route) throw notFound('Route not found', 'ROUTE_NOT_FOUND');

  const rows = await findRouteRows(routeId);
  const [dto] = buildRoutes(rows, options.includeInactiveStops ?? true);
  if (!dto) throw notFound('Route not found', 'ROUTE_NOT_FOUND');
  return dto;
}

export async function createRoute(input: RouteCreateInput): Promise<RouteDto> {
  const code = input.code.toUpperCase();
  if (await findRouteByCode(code)) {
    throw conflict('A route with this code already exists', 'ROUTE_CODE_TAKEN');
  }

  const id = randomUUID();
  const route = await insertRoute({
    id,
    code,
    name: input.name,
    description: input.description ?? null,
    origin: input.origin,
    destination: input.destination,
    color: input.color,
    isActive: input.isActive ?? true,
  });

  return getRoute(route!.id);
}

export async function updateRoute(routeId: string, input: RouteUpdateInput): Promise<RouteDto> {
  const existing = await findRoute(routeId);
  if (!existing) throw notFound('Route not found', 'ROUTE_NOT_FOUND');

  if (input.code) {
    const code = input.code.toUpperCase();
    const duplicate = await findRouteByCode(code);
    if (duplicate && duplicate.id !== routeId) {
      throw conflict('A route with this code already exists', 'ROUTE_CODE_TAKEN');
    }
    input = { ...input, code };
  }

  await updateRouteRow(routeId, input);
  return getRoute(routeId);
}

export async function disableRoute(routeId: string): Promise<RouteDto> {
  const existing = await findRoute(routeId);
  if (!existing) throw notFound('Route not found', 'ROUTE_NOT_FOUND');
  await updateRouteRow(routeId, { isActive: false });
  return getRoute(routeId);
}

export async function setRouteStops(routeId: string, input: RouteStopsInput): Promise<RouteDto> {
  const route = await findRoute(routeId);
  if (!route) throw notFound('Route not found', 'ROUTE_NOT_FOUND');

  const stopIds = input.stops.map((item) => item.stopId);
  const existingStops = await findStopsByIds(stopIds);
  if (existingStops.length !== new Set(stopIds).size) {
    throw badRequest('One or more stops do not exist or are disabled', 'INVALID_STOPS');
  }

  await replaceRouteStops(routeId, input.stops);
  return getRoute(routeId);
}
