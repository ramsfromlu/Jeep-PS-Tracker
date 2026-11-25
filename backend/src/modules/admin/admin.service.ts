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
  getOverviewData,
  listAdminUsers,
} from './admin.repository';
import type { AdminDriverPatchInput } from './admin.schemas';
import { periodRange } from './admin.period';
import type { AdminOverviewPeriod } from './admin.period';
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

function reportTitle(category: string): string {
  return category.replaceAll('_', ' ').replace(/\b\w/g, (char) => char.toUpperCase());
}

/**
 * One read-only response for every dashboard card. All aggregates come from
 * existing tables; no boarding or fare data is invented. See D021.
 */
export async function overview(period: AdminOverviewPeriod = 'week') {
  const range = periodRange(period);
  const data = await getOverviewData(range);

  const routeByRouteRow = new Map(data.routeRows.map((route) => [route.id, route]));
  const routeLabel = (routeId: string | null) => {
    if (!routeId) return { routeId: '', routeCode: null, routeName: null };
    const route = routeByRouteRow.get(routeId);
    return {
      routeId,
      routeCode: route?.code ?? null,
      routeName: route?.name ?? null,
    };
  };

  const dutyByRoute = data.dutyByRoute.map((row) => ({
    ...routeLabel(row.routeId),
    hours: Math.round((Number(row.seconds) / 3600) * 10) / 10,
    trips: Number(row.tripCount),
  }));
  const totalHours =
    Math.round(dutyByRoute.reduce((sum, row) => sum + row.hours, 0) * 10) / 10;

  const tripsByDay = data.tripsByDay.map((row) => ({
    day: row.day,
    byRoute: [{ ...routeLabel(row.routeId), count: Number(row.tripCount) }],
    total: Number(row.tripCount),
  }));
  // Merge the per-route rows that share a calendar day into a single stack.
  const dayMap = new Map<string, (typeof tripsByDay)[number]>();
  for (const entry of tripsByDay) {
    const existing = dayMap.get(entry.day);
    if (!existing) {
      dayMap.set(entry.day, { ...entry, byRoute: [...entry.byRoute] });
      continue;
    }
    existing.byRoute.push(...entry.byRoute);
    existing.total += entry.total;
  }

  const tripsByRoute = data.tripsByRoute.map((row) => ({
    ...routeLabel(row.routeId),
    count: Number(row.tripCount),
  }));

  const tripsByHour = Array.from({ length: 24 }, (_, hour) => ({
    hour,
    trips: Number(data.tripsByHour.find((row) => Number(row.hour) === hour)?.tripCount ?? 0),
  }));

  const routeTripsByRoute = new Map(
    data.tripsByRoute.map((row) => [row.routeId ?? '', Number(row.tripCount)]),
  );
  const waitingByStop = new Map(
    data.waitingByStop.map((row) => [row.stopId, Number(row.requestCount)]),
  );
  const routeIdsByStop = new Map<string, string[]>();
  for (const link of data.routeStopRows) {
    const ids = routeIdsByStop.get(link.stopId) ?? [];
    ids.push(link.routeId);
    routeIdsByStop.set(link.stopId, ids);
  }
  const stopIds = new Set<string>([
    ...data.stopRows.map((stop) => stop.id),
    ...waitingByStop.keys(),
  ]);
  const topStops = [...stopIds]
    .map((stopId) => {
      const routeIds = routeIdsByStop.get(stopId) ?? [];
      return {
        stopId,
        stopName: data.stopRows.find((stop) => stop.id === stopId)?.name ?? 'Unknown stop',
        waiting: waitingByStop.get(stopId) ?? 0,
        routeTrips: routeIds.reduce((sum, id) => sum + (routeTripsByRoute.get(id) ?? 0), 0),
        routes: routeIds
          .map((id) => routeByRouteRow.get(id)?.code)
          .filter((code): code is string => Boolean(code))
          .slice(0, 3),
      };
    })
    .filter((stop) => stop.waiting > 0 || stop.routeTrips > 0)
    .sort((a, b) => b.waiting - a.waiting || b.routeTrips - a.routeTrips)
    .slice(0, 6);

  const up = Number(data.ratingRows.find((row) => row.rating === 'up')?.ratingCount ?? 0);
  const down = Number(data.ratingRows.find((row) => row.rating === 'down')?.ratingCount ?? 0);
  const total = up + down;

  const activity = [
    ...data.recentTrips.map((row) => ({
      id: row.id,
      type: 'trip' as const,
      at: row.at,
      status: row.status,
      title: row.status === 'completed' ? 'Trip completed' : 'Trip started',
      detail: row.driverName ?? 'Driver',
      routeCode: row.routeCode,
    })),
    ...data.recentSos.map((row) => ({
      id: row.id,
      type: 'sos' as const,
      at: row.at,
      status: row.status,
      title: 'SOS alert',
      detail: row.driverName ?? 'Driver',
      routeCode: row.routeCode,
    })),
    ...data.recentReports.map((row) => ({
      id: row.id,
      type: 'report' as const,
      at: row.at,
      status: row.status,
      title: reportTitle(row.category),
      detail: row.reporterName ?? 'Student',
      routeCode: null,
    })),
  ].sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime()).slice(0, 8);

  return {
    period,
    range: { from: range.from.toISOString(), to: range.to.toISOString() },
    duty: {
      totalHours,
      byStatus: data.activeDuty.map((row) => ({
        status: row.status,
        drivers: Number(row.driverCount),
        hours: Math.round((Number(row.seconds) / 3600) * 10) / 10,
      })),
      byRoute: dutyByRoute,
    },
    trips: {
      total: tripsByRoute.reduce((sum, row) => sum + row.count, 0),
      byHour: tripsByHour,
      byDay: [...dayMap.values()].map((entry) => ({
        day: entry.day,
        total: entry.total,
        byRoute: entry.byRoute,
      })),
      byRoute: tripsByRoute,
    },
    topStops,
    ratings: {
      up,
      down,
      total,
      score: total === 0 ? null : Math.round((up / total) * 100),
    },
    activity,
  };
}
