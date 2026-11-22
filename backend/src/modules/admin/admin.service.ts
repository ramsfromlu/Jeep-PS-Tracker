import { conflict, notFound } from '../../lib/errors';
import { emitToAdmins } from '../../realtime/emitter';
import { sendPushToUsers } from '../notifications/notification.service';
import {
  revokeAllUserRefreshTokens,
  setUserActive,
} from '../auth/auth.repository';
import {
  findDriverById,
  listDrivers,
  updateDriver,
} from '../drivers/driver.repository';
import { toDriverDto } from '../drivers/driver.mapper';
import { forceOffline } from '../drivers/driver.service';
import { assignDriver } from '../jeepneys/jeepney.service';
import { getLiveLocations } from '../locations/location.service';
import { getActiveSos } from '../sos/sos.service';
import {
  getAdminCounts,
  getDailyTripCounts,
  getDemandAnalytics,
  listAdminUsers,
} from './admin.repository';
import type { AdminDriverPatchInput } from './admin.schemas';
import { getRouteTripStats, listAdminTrips } from '../trips/trip.repository';
import { listRoutes } from '../routes/route.service';

export async function stats() {
  const [counts, dailyTrips] = await Promise.all([getAdminCounts(), getDailyTripCounts()]);
  return { ...counts, dailyTrips };
}

export async function drivers(approval: 'pending' | 'approved' | 'all' = 'all') {
  const rows = await listDrivers({ approval });
  return rows.map(toDriverDto);
}

export async function approveDriver(
  adminId: string,
  driverId: string,
  jeepneyId?: string,
) {
  const row = await findDriverById(driverId);
  if (!row) throw notFound('Driver not found', 'DRIVER_NOT_FOUND');

  if (jeepneyId) {
    await assignDriver(jeepneyId, driverId);
  }

  await updateDriver(driverId, {
    isApproved: true,
    approvedAt: new Date(),
    approvedBy: adminId,
  });
  await setUserActive(row.user.id, true);

  const updated = await findDriverById(driverId);
  if (!updated) throw notFound('Driver not found', 'DRIVER_NOT_FOUND');

  await sendPushToUsers([row.user.id], {
    type: 'driver_approved',
    title: 'You are approved!',
    body: 'Your driver account is active. Assign your jeepney and go on duty to start sharing location.',
    data: { screen: 'driver-home' },
  }).catch(() => undefined);

  emitToAdmins('driver:approved', { driverId });
  return toDriverDto(updated);
}

export async function rejectDriver(adminId: string, driverId: string) {
  const row = await findDriverById(driverId);
  if (!row) throw notFound('Driver not found', 'DRIVER_NOT_FOUND');
  if (row.driver.isApproved) {
    throw conflict('Approved drivers cannot be rejected. Deactivate the account instead.', 'DRIVER_APPROVED');
  }

  await forceOffline(row, 'admin_rejected');
  await updateDriver(driverId, { isApproved: false, jeepneyId: null });
  await setUserActive(row.user.id, false);
  await revokeAllUserRefreshTokens(row.user.id);
  void adminId;

  emitToAdmins('driver:rejected', { driverId });
  return { ok: true };
}

export async function patchDriver(
  adminId: string,
  driverId: string,
  input: AdminDriverPatchInput,
) {
  const row = await findDriverById(driverId);
  if (!row) throw notFound('Driver not found', 'DRIVER_NOT_FOUND');

  if (input.forceOffline) await forceOffline(row, 'admin_override');

  if (input.jeepneyId !== undefined) {
    if (input.jeepneyId === null) {
      await updateDriver(driverId, { jeepneyId: null });
    } else {
      await assignDriver(input.jeepneyId, driverId);
    }
  }

  if (input.isApproved !== undefined) {
    if (!input.isApproved && row.driver.status !== 'offline') {
      throw conflict('Go the driver offline before removing approval', 'DRIVER_ON_DUTY');
    }
    await updateDriver(driverId, {
      isApproved: input.isApproved,
      approvedAt: input.isApproved ? new Date() : null,
      approvedBy: input.isApproved ? adminId : null,
    });
    await setUserActive(row.user.id, input.isApproved ? true : row.user.isActive);
  }

  const updated = await findDriverById(driverId);
  if (!updated) throw notFound('Driver not found', 'DRIVER_NOT_FOUND');
  return toDriverDto(updated);
}

export async function forceDriverOffline(driverId: string) {
  const row = await findDriverById(driverId);
  if (!row) throw notFound('Driver not found', 'DRIVER_NOT_FOUND');
  await forceOffline(row, 'admin_force_offline');
  const updated = await findDriverById(driverId);
  if (!updated) throw notFound('Driver not found', 'DRIVER_NOT_FOUND');
  return toDriverDto(updated);
}

export async function liveSnapshot() {
  const [jeepneys, sos] = await Promise.all([getLiveLocations(), getActiveSos()]);
  return { jeepneys, sos, serverTime: new Date() };
}

export async function users(role?: 'student' | 'driver' | 'admin') {
  return listAdminUsers(role);
}

export async function trips(filter: {
  routeId?: string;
  status?: 'active' | 'completed';
  from?: Date;
  to?: Date;
  page: number;
  pageSize: number;
}) {
  const result = await listAdminTrips({
    ...filter,
    offset: (filter.page - 1) * filter.pageSize,
    limit: filter.pageSize,
  });
  return {
    items: result.items.map((row) => ({
      ...row.trip,
      driverId: row.driverId,
      driverName: row.driverName,
      routeName: row.route?.name ?? null,
      routeCode: row.route?.code ?? null,
      plateNo: row.jeepney?.plateNo ?? null,
    })),
    total: result.total,
    page: filter.page,
    pageSize: filter.pageSize,
  };
}

export async function routeAnalytics() {
  const [routes, stats, live] = await Promise.all([
    listRoutes({ includeInactiveStops: false }),
    getRouteTripStats(),
    getLiveLocations(),
  ]);

  const statByRoute = new Map(stats.map((item) => [item.routeId, item]));
  const activeByRoute = new Map<string, number>();
  for (const jeepney of live) {
    if (!jeepney.routeId) continue;
    activeByRoute.set(jeepney.routeId, (activeByRoute.get(jeepney.routeId) ?? 0) + 1);
  }

  return routes.map((route) => ({
    route: {
      id: route.id,
      code: route.code,
      name: route.name,
      color: route.color,
      isActive: route.isActive,
    },
    activeJeepneys: activeByRoute.get(route.id) ?? 0,
    completedTrips: statByRoute.get(route.id)?.tripCount ?? 0,
    avgDurationMinutes: statByRoute.get(route.id)?.avgDurationMinutes ?? null,
    avgDistanceKm: statByRoute.get(route.id)?.avgDistanceKm ?? null,
    lastTripAt: statByRoute.get(route.id)?.lastTripAt ?? null,
  }));
}

export async function demandAnalytics() {
  return getDemandAnalytics();
}
