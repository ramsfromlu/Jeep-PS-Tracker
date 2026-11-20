import type { Driver, Jeepney, Route } from '../db/schema';
import { roomForJeepney, roomForRoute, emitToRoom, emitToAdmins } from './emitter';

export interface LocationBroadcast {
  jeepneyId: string;
  driverId: string;
  routeId: string | null;
  lat: number;
  lng: number;
  speed: number | null;
  heading: number | null;
  accuracy: number | null;
  recordedAt: Date;
  receivedAt: Date;
}

export function broadcastLocation(payload: LocationBroadcast): void {
  emitToRoom(roomForJeepney(payload.jeepneyId), 'location:update', payload);
  if (payload.routeId) emitToRoom(roomForRoute(payload.routeId), 'location:update', payload);
  emitToAdmins('location:update', payload);
}

export interface DriverStatusBroadcast {
  driverId: string;
  jeepneyId: string | null;
  routeId: string | null;
  status: Driver['status'];
  seatAvailability: number | null;
  lastSeenAt: Date | null;
}

export function broadcastDriverStatus(payload: DriverStatusBroadcast): void {
  emitToAdmins('driver:status', payload);
  if (payload.routeId) emitToRoom(roomForRoute(payload.routeId), 'driver:status', payload);
  if (payload.jeepneyId) {
    emitToRoom(roomForJeepney(payload.jeepneyId), 'driver:status', payload);
  }
}

export function broadcastJeepneyOffline(payload: {
  jeepneyId: string;
  driverId: string;
  routeId: string | null;
  lastSeenAt: Date | null;
}): void {
  emitToAdmins('jeepney:offline', payload);
  if (payload.routeId) emitToRoom(roomForRoute(payload.routeId), 'jeepney:offline', payload);
  emitToRoom(roomForJeepney(payload.jeepneyId), 'jeepney:offline', payload);
}

export function buildDriverStatusPayload(
  driver: Driver,
  jeepney: Jeepney | null,
  route: Route | null,
): DriverStatusBroadcast {
  return {
    driverId: driver.id,
    jeepneyId: jeepney?.id ?? null,
    routeId: route?.id ?? jeepney?.routeId ?? null,
    status: driver.status,
    seatAvailability: driver.seatAvailability,
    lastSeenAt: driver.lastSeenAt,
  };
}
