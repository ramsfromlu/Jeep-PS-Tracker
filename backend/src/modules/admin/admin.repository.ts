import { and, count, desc, eq, gte, isNotNull, isNull, lt, ne, sql } from 'drizzle-orm';
import { db } from '../../db/client';
import {
  crowdReports,
  driverRatings,
  drivers,
  jeepneys,
  lostFound,
  reports,
  routeStops,
  routes,
  sosAlerts,
  stops,
  trips,
  users,
  waitingRequests,
} from '../../db/schema';
import type { PeriodRange } from './admin.period';

export async function getAdminCounts() {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const [
    usersRow,
    studentsRow,
    driversRow,
    pendingDriversRow,
    activeDriversRow,
    jeepneysRow,
    routesRow,
    openReportsRow,
    activeSosRow,
    tripsTodayRow,
  ] = await Promise.all([
    db.select({ total: count() }).from(users),
    db.select({ total: count() }).from(users).where(eq(users.role, 'student')),
    db.select({ total: count() }).from(drivers),
    db.select({ total: count() }).from(drivers).where(eq(drivers.isApproved, false)),
    db.select({ total: count() }).from(drivers).where(ne(drivers.status, 'offline')),
    db.select({ total: count() }).from(jeepneys).where(eq(jeepneys.isActive, true)),
    db.select({ total: count() }).from(routes).where(eq(routes.isActive, true)),
    db.select({ total: count() }).from(reports).where(ne(reports.status, 'resolved')),
    db.select({ total: count() }).from(sosAlerts).where(ne(sosAlerts.status, 'resolved')),
    db.select({ total: count() }).from(trips).where(gte(trips.startedAt, startOfDay)),
  ]);

  return {
    users: Number(usersRow[0]?.total ?? 0),
    students: Number(studentsRow[0]?.total ?? 0),
    drivers: Number(driversRow[0]?.total ?? 0),
    pendingDrivers: Number(pendingDriversRow[0]?.total ?? 0),
    activeDrivers: Number(activeDriversRow[0]?.total ?? 0),
    jeepneys: Number(jeepneysRow[0]?.total ?? 0),
    routes: Number(routesRow[0]?.total ?? 0),
    openReports: Number(openReportsRow[0]?.total ?? 0),
    activeSos: Number(activeSosRow[0]?.total ?? 0),
    tripsToday: Number(tripsTodayRow[0]?.total ?? 0),
  };
}

export async function listAdminUsers(role?: 'student' | 'driver' | 'admin') {
  return db
    .select({
      id: users.id,
      email: users.email,
      displayName: users.displayName,
      phone: users.phone,
      role: users.role,
      isActive: users.isActive,
      createdAt: users.createdAt,
      driverId: drivers.id,
      driverStatus: drivers.status,
      driverApproved: drivers.isApproved,
      plateNo: jeepneys.plateNo,
    })
    .from(users)
    .leftJoin(drivers, eq(drivers.userId, users.id))
    .leftJoin(jeepneys, eq(drivers.jeepneyId, jeepneys.id))
    .where(role ? eq(users.role, role) : undefined)
    .orderBy(desc(users.createdAt));
}

export async function countRouteTripsToday() {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const [row] = await db
    .select({ total: count() })
    .from(trips)
    .where(and(gte(trips.startedAt, startOfDay), eq(trips.status, 'completed')));
  return Number(row?.total ?? 0);
}

export async function getDailyTripCounts() {
  const rows = await db
    .select({
      day: sql<string>`DATE(${trips.startedAt})`,
      total: count(),
    })
    .from(trips)
    .where(gte(trips.startedAt, new Date(Date.now() - 14 * 24 * 60 * 60 * 1000)))
    .groupBy(sql`DATE(${trips.startedAt})`)
    .orderBy(sql`DATE(${trips.startedAt})`);
  return rows.map((row) => ({ day: row.day, total: Number(row.total) }));
}

export async function getDemandAnalytics() {
  const since7d = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000);

  const [hourly, waitingByRoute, tripsByRoute, crowd, openLostFound] = await Promise.all([
    db
      .select({ hour: sql<number>`HOUR(${waitingRequests.createdAt})`, total: count() })
      .from(waitingRequests)
      .where(gte(waitingRequests.createdAt, since7d))
      .groupBy(sql`HOUR(${waitingRequests.createdAt})`)
      .orderBy(sql`HOUR(${waitingRequests.createdAt})`),
    db
      .select({
        routeId: waitingRequests.routeId,
        routeCode: routes.code,
        routeName: routes.name,
        total: count(),
      })
      .from(waitingRequests)
      .leftJoin(routes, eq(waitingRequests.routeId, routes.id))
      .where(gte(waitingRequests.createdAt, since7d))
      .groupBy(waitingRequests.routeId, routes.code, routes.name),
    db
      .select({
        routeId: trips.routeId,
        routeCode: routes.code,
        routeName: routes.name,
        total: count(),
      })
      .from(trips)
      .leftJoin(routes, eq(trips.routeId, routes.id))
      .where(gte(trips.startedAt, since7d))
      .groupBy(trips.routeId, routes.code, routes.name),
    db
      .select({ level: crowdReports.level, total: count() })
      .from(crowdReports)
      .where(gte(crowdReports.createdAt, since24h))
      .groupBy(crowdReports.level),
    db.select({ total: count() }).from(lostFound).where(eq(lostFound.status, 'open')),
  ]);

  const hours = Array.from({ length: 24 }, (_, hour) => ({
    hour,
    waiting: Number(hourly.find((row) => Number(row.hour) === hour)?.total ?? 0),
  }));

  const routeKeys = new Set<string>([
    ...waitingByRoute.map((row) => row.routeId).filter((id): id is string => id !== null),
    ...tripsByRoute.map((row) => row.routeId).filter((id): id is string => id !== null),
  ]);

  const routeDemand = [...routeKeys]
    .map((routeId) => {
      const waiting = waitingByRoute.find((row) => row.routeId === routeId);
      const tripRow = tripsByRoute.find((row) => row.routeId === routeId);
      return {
        routeId,
        routeCode: waiting?.routeCode ?? tripRow?.routeCode ?? null,
        routeName: waiting?.routeName ?? tripRow?.routeName ?? null,
        waiting: Number(waiting?.total ?? 0),
        trips: Number(tripRow?.total ?? 0),
      };
    })
    .sort((a, b) => b.waiting + b.trips - (a.waiting + a.trips));

  return {
    hours,
    routes: routeDemand,
    crowd: {
      low: Number(crowd.find((row) => row.level === 'low')?.total ?? 0),
      medium: Number(crowd.find((row) => row.level === 'medium')?.total ?? 0),
      high: Number(crowd.find((row) => row.level === 'high')?.total ?? 0),
    },
    openLostFound: Number(openLostFound[0]?.total ?? 0),
  };
}

/** All reads for the single dashboard overview response. No writes, no new tables. */
export async function getOverviewData(range: PeriodRange) {
  const tripWindow = and(gte(trips.startedAt, range.from), lt(trips.startedAt, range.to));
  const createdWindow = (column: typeof waitingRequests.createdAt) =>
    and(gte(column, range.from), lt(column, range.to));

  const [
    routeRows,
    stopRows,
    routeStopRows,
    dutyByRoute,
    activeDuty,
    tripsByHour,
    tripsByDay,
    tripsByRoute,
    waitingByStop,
    ratingRows,
    recentTrips,
    recentSos,
    recentReports,
  ] = await Promise.all([
    db.select({ id: routes.id, code: routes.code, name: routes.name }).from(routes),
    db
      .select({ id: stops.id, name: stops.name })
      .from(stops)
      .where(isNull(stops.deletedAt)),
    db.select({ routeId: routeStops.routeId, stopId: routeStops.stopId }).from(routeStops),
    db
      .select({
        routeId: trips.routeId,
        seconds: sql<number>`COALESCE(SUM(TIMESTAMPDIFF(SECOND, ${trips.startedAt}, COALESCE(${trips.endedAt}, ${range.to}))), 0)`,
        tripCount: count(),
      })
      .from(trips)
      .where(and(tripWindow, eq(trips.status, 'completed')))
      .groupBy(trips.routeId),
    db
      .select({
        status: drivers.status,
        driverCount: count(),
        seconds: sql<number>`COALESCE(SUM(TIMESTAMPDIFF(SECOND, ${drivers.dutyStartedAt}, NOW())), 0)`,
      })
      .from(drivers)
      .where(and(ne(drivers.status, 'offline'), isNotNull(drivers.dutyStartedAt)))
      .groupBy(drivers.status),
    db
      .select({
        hour: sql<number>`HOUR(DATE_ADD(${trips.startedAt}, INTERVAL 8 HOUR))`,
        tripCount: count(),
      })
      .from(trips)
      .where(tripWindow)
      .groupBy(sql`HOUR(DATE_ADD(${trips.startedAt}, INTERVAL 8 HOUR))`),
    db
      .select({
        day: sql<string>`DATE(DATE_ADD(${trips.startedAt}, INTERVAL 8 HOUR))`,
        routeId: trips.routeId,
        tripCount: count(),
      })
      .from(trips)
      .where(tripWindow)
      .groupBy(sql`DATE(DATE_ADD(${trips.startedAt}, INTERVAL 8 HOUR))`, trips.routeId)
      .orderBy(sql`DATE(DATE_ADD(${trips.startedAt}, INTERVAL 8 HOUR))`),
    db
      .select({ routeId: trips.routeId, tripCount: count() })
      .from(trips)
      .where(tripWindow)
      .groupBy(trips.routeId),
    db
      .select({ stopId: waitingRequests.stopId, requestCount: count() })
      .from(waitingRequests)
      .where(createdWindow(waitingRequests.createdAt))
      .groupBy(waitingRequests.stopId),
    db
      .select({ rating: driverRatings.rating, ratingCount: count() })
      .from(driverRatings)
      .where(
        and(
          gte(driverRatings.createdAt, range.from),
          lt(driverRatings.createdAt, range.to),
        ),
      )
      .groupBy(driverRatings.rating),
    db
      .select({
        id: trips.id,
        status: trips.status,
        at: trips.startedAt,
        driverName: users.displayName,
        routeCode: routes.code,
      })
      .from(trips)
      .leftJoin(drivers, eq(trips.driverId, drivers.id))
      .leftJoin(users, eq(drivers.userId, users.id))
      .leftJoin(routes, eq(trips.routeId, routes.id))
      .where(tripWindow)
      .orderBy(desc(trips.startedAt))
      .limit(4),
    db
      .select({
        id: sosAlerts.id,
        status: sosAlerts.status,
        at: sosAlerts.createdAt,
        driverName: users.displayName,
        routeCode: routes.code,
      })
      .from(sosAlerts)
      .leftJoin(drivers, eq(sosAlerts.driverId, drivers.id))
      .leftJoin(users, eq(drivers.userId, users.id))
      .leftJoin(routes, eq(sosAlerts.routeId, routes.id))
      .where(
        and(
          gte(sosAlerts.createdAt, range.from),
          lt(sosAlerts.createdAt, range.to),
        ),
      )
      .orderBy(desc(sosAlerts.createdAt))
      .limit(4),
    db
      .select({
        id: reports.id,
        status: reports.status,
        category: reports.category,
        at: reports.createdAt,
        reporterName: users.displayName,
      })
      .from(reports)
      .leftJoin(users, eq(reports.reporterId, users.id))
      .where(
        and(
          gte(reports.createdAt, range.from),
          lt(reports.createdAt, range.to),
        ),
      )
      .orderBy(desc(reports.createdAt))
      .limit(4),
  ]);

  return {
    routeRows,
    stopRows,
    routeStopRows,
    dutyByRoute,
    activeDuty,
    tripsByHour,
    tripsByDay,
    tripsByRoute,
    waitingByStop,
    ratingRows,
    recentTrips,
    recentSos,
    recentReports,
  };
}
