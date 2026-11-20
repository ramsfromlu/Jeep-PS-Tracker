import { randomUUID } from 'node:crypto';
import { env } from '../../config/env';
import { badRequest, conflict, notFound } from '../../lib/errors';
import { haversineMeters } from '../../lib/geo';
import { logger } from '../../lib/logger';
import { findRoute } from '../routes/route.repository';
import { sendPushToUsers } from '../notifications/notification.service';
import {
  countActiveJeepneysByRoute,
  deleteRouteSubscription,
  deleteStopAlert,
  findStopInRoute,
  listStopAlertsForRoute,
  listStudentRouteSubscriptions,
  listStudentStopAlerts,
  markStopAlertNotified,
  upsertRouteSubscription,
  upsertStopAlert,
} from './alert.repository';
import type { RouteSubscriptionCreateInput, StopAlertCreateInput } from './alert.schemas';

const staleCutoff = () => new Date(Date.now() - env.LOCATION_STALE_MINUTES * 60 * 1000);

export async function getStopAlerts(studentId: string) {
  const rows = await listStudentStopAlerts(studentId);
  return rows.map((row) => ({
    id: row.alert.id,
    routeId: row.alert.routeId,
    routeName: row.route.name,
    stopId: row.alert.stopId,
    stopName: row.stop.name,
    radiusMeters: row.alert.radiusMeters,
    lastNotifiedAt: row.alert.lastNotifiedAt,
    createdAt: row.alert.createdAt,
  }));
}

export async function createStopAlert(studentId: string, input: StopAlertCreateInput) {
  const route = await findRoute(input.routeId);
  if (!route) throw notFound('Route not found', 'ROUTE_NOT_FOUND');
  if (!(await findStopInRoute(input.routeId, input.stopId))) {
    throw badRequest('Stop does not belong to this route', 'STOP_NOT_IN_ROUTE');
  }

  await upsertStopAlert({
    id: randomUUID(),
    studentId,
    routeId: input.routeId,
    stopId: input.stopId,
    radiusMeters: input.radiusMeters ?? env.STOP_ALERT_RADIUS_METERS,
  });

  return getStopAlerts(studentId);
}

export async function removeStopAlert(studentId: string, alertId: string) {
  await deleteStopAlert(studentId, alertId);
  return getStopAlerts(studentId);
}

export async function getRouteSubscriptions(studentId: string) {
  const rows = await listStudentRouteSubscriptions(studentId);
  const counts = await countActiveJeepneysByRoute(
    rows.map((row) => row.route.id),
    staleCutoff(),
  );

  return rows.map((row) => ({
    id: row.subscription.id,
    routeId: row.route.id,
    routeCode: row.route.code,
    routeName: row.route.name,
    routeColor: row.route.color,
    notifyOnDuty: row.subscription.notifyOnDuty,
    isActiveNow: (counts.get(row.route.id) ?? 0) > 0,
    activeJeepneys: counts.get(row.route.id) ?? 0,
    createdAt: row.subscription.createdAt,
  }));
}

export async function subscribeToRoute(
  studentId: string,
  input: RouteSubscriptionCreateInput,
) {
  const route = await findRoute(input.routeId);
  if (!route) throw notFound('Route not found', 'ROUTE_NOT_FOUND');
  if (!route.isActive) throw conflict('This route is not active', 'ROUTE_INACTIVE');

  await upsertRouteSubscription({
    id: randomUUID(),
    studentId,
    routeId: input.routeId,
    notifyOnDuty: input.notifyOnDuty ?? true,
  });

  return getRouteSubscriptions(studentId);
}

export async function unsubscribeFromRoute(studentId: string, routeId: string) {
  await deleteRouteSubscription(studentId, routeId);
  return getRouteSubscriptions(studentId);
}

export interface LocationAlertInput {
  routeId: string;
  jeepneyId: string;
  plateNo: string;
  routeName: string;
  lat: number;
  lng: number;
  driverStatus: 'offline' | 'on_route' | 'full' | 'on_break';
}

/**
 * Runs after a location is stored. One push per student per update (nearest matching stop),
 * with a per-alert cooldown so a jeep idling near a stop cannot spam.
 */
export async function evaluateStopAlerts(input: LocationAlertInput): Promise<void> {
  if (input.driverStatus === 'on_break') return;

  const alerts = await listStopAlertsForRoute(input.routeId);
  if (alerts.length === 0) return;

  const now = Date.now();
  const cooldownMs = env.STOP_ALERT_COOLDOWN_MINUTES * 60 * 1000;
  const candidates = new Map<
    string,
    { alertId: string; studentId: string; stopName: string; distance: number }
  >();

  for (const alert of alerts) {
    if (alert.lastNotifiedAt && now - alert.lastNotifiedAt.getTime() < cooldownMs) continue;
    const distance = haversineMeters(input, { lat: alert.stopLat, lng: alert.stopLng });
    if (distance > alert.radiusMeters) continue;

    const existing = candidates.get(alert.studentId);
    if (!existing || distance < existing.distance) {
      candidates.set(alert.studentId, {
        alertId: alert.id,
        studentId: alert.studentId,
        stopName: alert.stopName,
        distance,
      });
    }
  }

  if (candidates.size === 0) return;

  await Promise.all(
    [...candidates.values()].map(async (candidate) => {
      try {
        await sendPushToUsers([candidate.studentId], {
          type: 'near_stop',
          title: `Jeep near ${candidate.stopName}`,
          body: `${input.plateNo} is about ${Math.max(50, Math.round(candidate.distance / 50) * 50)} m away.`,
          data: {
            screen: 'student-track',
            routeId: input.routeId,
            jeepneyId: input.jeepneyId,
            stopId: alerts.find((alert) => alert.id === candidate.alertId)?.stopId ?? '',
          },
        });
        await markStopAlertNotified(candidate.alertId);
      } catch (error) {
        logger.warn({ err: error, studentId: candidate.studentId }, 'Stop alert failed');
      }
    }),
  );
}
