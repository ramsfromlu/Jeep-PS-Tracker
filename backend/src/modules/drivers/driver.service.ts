import { randomUUID } from 'node:crypto';
import { badRequest, forbidden, notFound } from '../../lib/errors';
import { logger } from '../../lib/logger';
import { emitToRoom, roomForRoute } from '../../realtime/emitter';
import { sendPushToUsers } from '../notifications/notification.service';
import { broadcastDriverStatus, broadcastJeepneyOffline, buildDriverStatusPayload } from '../../realtime/events';
import { findJeepney } from '../jeepneys/jeepney.repository';
import { listSubscriberIdsForRoute } from '../alerts/alert.repository';
import { insertTrip } from '../trips/trip.repository';
import {
  closeActiveTrips,
  findActiveTrip,
  findDriverById,
  findDriverByUserId,
  getDriverDaySummary,
  getUnreadMessageCount,
  listDrivers,
  updateDriver,
} from './driver.repository';
import { toDriverDto, toPublicDriverDto, type DriverWithDetailsRow } from './driver.mapper';
import type { DriverDutyInput, DriverProfileInput } from './driver.schemas';
import { listDriverTrips } from '../trips/trip.repository';

function requireDriver(row: DriverWithDetailsRow | null): DriverWithDetailsRow {
  if (!row) throw forbidden('Driver profile not found for this account', 'DRIVER_PROFILE_MISSING');
  return row;
}

async function detailsFor(userId: string): Promise<DriverWithDetailsRow> {
  return requireDriver(await findDriverByUserId(userId));
}

export async function getMe(userId: string) {
  const row = await detailsFor(userId);
  return {
    driver: toDriverDto(row),
    activeTrip: await findActiveTrip(row.driver.id),
  };
}

export async function updateProfile(userId: string, input: DriverProfileInput) {
  const row = await detailsFor(userId);

  if (input.seatAvailability != null) {
    const capacity = row.jeepney?.capacity ?? 18;
    if (input.seatAvailability > capacity) {
      throw badRequest(`Seat availability cannot exceed capacity (${capacity})`, 'INVALID_SEATS');
    }
  }

  const patch: { licenseNo?: string; seatAvailability?: number | null } = {};
  if (input.licenseNo !== undefined) patch.licenseNo = input.licenseNo;
  if (input.seatAvailability !== undefined) patch.seatAvailability = input.seatAvailability;
  if (Object.keys(patch).length > 0) await updateDriver(row.driver.id, patch);

  return getMe(userId);
}

export async function setDuty(userId: string, input: DriverDutyInput) {
  const row = await detailsFor(userId);
  const driver = row.driver;

  if (input.status === 'offline') {
    const wasOnDuty = driver.status !== 'offline';
    await updateDriver(driver.id, {
      status: 'offline',
      dutyStartedAt: null,
      seatAvailability: null,
    });
    await closeActiveTrips(driver.id);

    if (wasOnDuty) {
      broadcastDriverStatus(buildDriverStatusPayload({ ...driver, status: 'offline', seatAvailability: null, dutyStartedAt: null }, row.jeepney, row.route));
      if (row.jeepney) {
        broadcastJeepneyOffline({
          jeepneyId: row.jeepney.id,
          driverId: driver.id,
          routeId: row.route?.id ?? row.jeepney.routeId,
          lastSeenAt: driver.lastSeenAt,
        });
      }
    }

    return getMe(userId);
  }

  if (!driver.isApproved) {
    throw forbidden('Your driver account is pending admin approval', 'DRIVER_NOT_APPROVED');
  }

  if (input.jeepneyId && driver.jeepneyId && input.jeepneyId !== driver.jeepneyId) {
    throw forbidden('You can only go on duty with your assigned jeepney', 'JEEPNEY_NOT_ASSIGNED');
  }

  const jeepneyId = input.jeepneyId ?? driver.jeepneyId;
  if (!jeepneyId) {
    throw badRequest('No jeepney is assigned to you yet. Contact the admin.', 'JEEPNEY_REQUIRED');
  }

  const jeepney = await findJeepney(jeepneyId);
  if (!jeepney || !jeepney.isActive) {
    throw badRequest('Your jeepney is not active. Contact the admin.', 'JEEPNEY_INACTIVE');
  }
  if (!jeepney.routeId) {
    throw badRequest('Your jeepney has no route assigned. Contact the admin.', 'ROUTE_REQUIRED');
  }

  const wasOffline = driver.status === 'offline';
  const now = new Date();
  const capacity = jeepney.capacity;

  let seats =
    input.seatAvailability !== undefined ? input.seatAvailability : driver.seatAvailability;
  if (input.status === 'full') seats = 0;
  if (seats != null) seats = Math.max(0, Math.min(capacity, seats));

  await updateDriver(driver.id, {
    status: input.status,
    seatAvailability: seats ?? null,
    dutyStartedAt: wasOffline ? now : driver.dutyStartedAt ?? now,
    lastSeenAt: wasOffline ? null : driver.lastSeenAt,
  });

  let activeTrip = await findActiveTrip(driver.id);
  if (!activeTrip) {
    activeTrip = await insertTrip({
      id: randomUUID(),
      driverId: driver.id,
      jeepneyId: jeepney.id,
      routeId: jeepney.routeId,
      status: 'active',
      startedAt: now,
    });
  }

  const refreshed = requireDriver(await findDriverByUserId(userId));
  broadcastDriverStatus(buildDriverStatusPayload(refreshed.driver, refreshed.jeepney, refreshed.route));

  if (wasOffline) {
    emitToRoom(roomForRoute(jeepney.routeId), 'route:duty', {
      routeId: jeepney.routeId,
      driverId: driver.id,
      jeepneyId: jeepney.id,
      status: input.status,
    });
    await notifyRouteSubscribers(refreshed);
  }

  return {
    driver: toDriverDto(refreshed),
    activeTrip,
  };
}

async function notifyRouteSubscribers(row: DriverWithDetailsRow): Promise<void> {
  if (!row.route || !row.jeepney) return;
  try {
    const subscriberIds = (await listSubscriberIdsForRoute(row.route.id)).filter(
      (id) => id !== row.driver.userId,
    );
    if (subscriberIds.length === 0) return;

    await sendPushToUsers(subscriberIds, {
      type: 'route_duty',
      title: `Jeepney on duty: ${row.route.name}`,
      body: `${row.jeepney.bodyNo ?? row.jeepney.plateNo} is now on duty. Tap to view the live map.`,
      data: {
        screen: 'student-track',
        routeId: row.route.id,
        jeepneyId: row.jeepney.id,
        driverId: row.driver.id,
      },
    });
  } catch (error) {
    logger.warn({ err: error, driverId: row.driver.id }, 'Failed to notify route subscribers');
  }
}

/** Used by the stale-duty sweeper and admin overrides. */
export async function forceOffline(row: DriverWithDetailsRow, reason: string): Promise<void> {
  if (row.driver.status === 'offline') return;

  await updateDriver(row.driver.id, {
    status: 'offline',
    dutyStartedAt: null,
    seatAvailability: null,
  });
  await closeActiveTrips(row.driver.id);
  broadcastDriverStatus(
    buildDriverStatusPayload({ ...row.driver, status: 'offline', seatAvailability: null }, row.jeepney, row.route),
  );
  if (row.jeepney) {
    broadcastJeepneyOffline({
      jeepneyId: row.jeepney.id,
      driverId: row.driver.id,
      routeId: row.route?.id ?? row.jeepney.routeId,
      lastSeenAt: row.driver.lastSeenAt,
    });
  }
  logger.info({ driverId: row.driver.id, reason }, 'Driver forced offline');
}

export async function getPublicDriver(driverId: string) {
  const row = await findDriverById(driverId);
  if (!row || !row.driver.isApproved || !row.user.isActive) {
    throw notFound('Driver not found', 'DRIVER_NOT_FOUND');
  }
  return toPublicDriverDto(row);
}

export async function listAll(filter: { approval?: 'pending' | 'approved' | 'all' } = {}) {
  const rows = await listDrivers(filter);
  return rows.map(toDriverDto);
}

export async function getTrips(userId: string, page: number, pageSize: number) {
  const row = await detailsFor(userId);
  const { items, total } = await listDriverTrips(row.driver.id, (page - 1) * pageSize, pageSize);
  return {
    items: items.map((item) => ({
      ...item.trip,
      route: item.route
        ? { id: item.route.id, code: item.route.code, name: item.route.name, color: item.route.color }
        : null,
      jeepney: item.jeepney
        ? { id: item.jeepney.id, plateNo: item.jeepney.plateNo, bodyNo: item.jeepney.bodyNo }
        : null,
    })),
    total,
  };
}

export async function getUnreadCount(userId: string): Promise<number> {
  return getUnreadMessageCount(userId);
}

export async function getDailySummary(userId: string, date?: string) {
  const row = await detailsFor(userId);
  const day = date ?? new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const start = new Date(`${day}T00:00:00+08:00`);
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
  const summary = await getDriverDaySummary(row.driver.id, start, end);
  return {
    ...summary,
    date: day,
    driverId: row.driver.id,
    driverName: row.user.displayName,
    jeepney: row.jeepney
      ? { id: row.jeepney.id, plateNo: row.jeepney.plateNo, bodyNo: row.jeepney.bodyNo }
      : null,
  };
}
