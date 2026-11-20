import { and, desc, eq, gte, ne } from 'drizzle-orm';
import { alias } from 'drizzle-orm/mysql-core';
import { db } from '../../db/client';
import { drivers, jeepneys, routes, sosAlerts, users } from '../../db/schema';

const driverUser = alias(users, 'sos_driver_user');

const selection = {
  sos: sosAlerts,
  driverName: driverUser.displayName,
  driverUserId: driverUser.id,
  plateNo: jeepneys.plateNo,
  routeName: routes.name,
};

export async function insertSos(values: typeof sosAlerts.$inferInsert) {
  await db.insert(sosAlerts).values(values);
  return findSos(values.id);
}

export async function findSos(sosId: string) {
  const [row] = await db
    .select(selection)
    .from(sosAlerts)
    .innerJoin(drivers, eq(sosAlerts.driverId, drivers.id))
    .innerJoin(driverUser, eq(drivers.userId, driverUser.id))
    .innerJoin(jeepneys, eq(sosAlerts.jeepneyId, jeepneys.id))
    .leftJoin(routes, eq(sosAlerts.routeId, routes.id))
    .where(eq(sosAlerts.id, sosId))
    .limit(1);
  return row ?? null;
}

export async function listActiveSos() {
  return db
    .select(selection)
    .from(sosAlerts)
    .innerJoin(drivers, eq(sosAlerts.driverId, drivers.id))
    .innerJoin(driverUser, eq(drivers.userId, driverUser.id))
    .innerJoin(jeepneys, eq(sosAlerts.jeepneyId, jeepneys.id))
    .leftJoin(routes, eq(sosAlerts.routeId, routes.id))
    .where(ne(sosAlerts.status, 'resolved'))
    .orderBy(desc(sosAlerts.createdAt));
}

export async function findRecentActiveSos(driverId: string, since: Date) {
  const [row] = await db
    .select()
    .from(sosAlerts)
    .where(
      and(
        eq(sosAlerts.driverId, driverId),
        ne(sosAlerts.status, 'resolved'),
        gte(sosAlerts.createdAt, since),
      ),
    )
    .limit(1);
  return row ?? null;
}

export async function updateSos(
  sosId: string,
  patch: Partial<typeof sosAlerts.$inferInsert>,
) {
  await db.update(sosAlerts).set(patch).where(eq(sosAlerts.id, sosId));
  return findSos(sosId);
}

export async function countActiveSos(): Promise<number> {
  const rows = await db
    .select({ id: sosAlerts.id })
    .from(sosAlerts)
    .where(ne(sosAlerts.status, 'resolved'));
  return rows.length;
}
