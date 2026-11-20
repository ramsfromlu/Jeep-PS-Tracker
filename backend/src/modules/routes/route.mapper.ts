import type { Jeepney, Route, Stop } from '../../db/schema';

export interface RouteSummaryDto {
  id: string;
  code: string;
  name: string;
  origin: string;
  destination: string;
  color: string;
  isActive: boolean;
}

export function toRouteSummary(route: Route | null | undefined): RouteSummaryDto | null {
  if (!route) return null;
  return {
    id: route.id,
    code: route.code,
    name: route.name,
    origin: route.origin,
    destination: route.destination,
    color: route.color,
    isActive: route.isActive,
  };
}

export interface StopDto {
  id: string;
  name: string;
  lat: number;
  lng: number;
  isActive: boolean;
  sequence?: number;
}

export function toStopDto(stop: Stop, sequence?: number): StopDto {
  return {
    id: stop.id,
    name: stop.name,
    lat: stop.lat,
    lng: stop.lng,
    isActive: stop.isActive,
    ...(sequence !== undefined ? { sequence } : {}),
  };
}

export interface RouteDto {
  id: string;
  code: string;
  name: string;
  description: string | null;
  origin: string;
  destination: string;
  color: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  stops: StopDto[];
}

export function toRouteDto(route: Route, stops: StopDto[]): RouteDto {
  return {
    id: route.id,
    code: route.code,
    name: route.name,
    description: route.description,
    origin: route.origin,
    destination: route.destination,
    color: route.color,
    isActive: route.isActive,
    createdAt: route.createdAt,
    updatedAt: route.updatedAt,
    stops,
  };
}

export interface JeepneyDto {
  id: string;
  plateNo: string;
  bodyNo: string | null;
  model: string | null;
  capacity: number;
  isActive: boolean;
  routeId: string | null;
  route: RouteSummaryDto | null;
}

export function toJeepneyDto(
  jeepney: Jeepney | null | undefined,
  route?: Route | null,
): JeepneyDto | null {
  if (!jeepney) return null;
  return {
    id: jeepney.id,
    plateNo: jeepney.plateNo,
    bodyNo: jeepney.bodyNo,
    model: jeepney.model,
    capacity: jeepney.capacity,
    isActive: jeepney.isActive,
    routeId: jeepney.routeId,
    route: toRouteSummary(route),
  };
}
