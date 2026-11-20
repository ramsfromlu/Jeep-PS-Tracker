import { asc, eq } from 'drizzle-orm';
import { db } from '../../db/client';
import { drivers, jeepneys, routes, users } from '../../db/schema';

const jeepneySelection = {
  jeepney: jeepneys,
  route: routes,
  driverId: drivers.id,
  driverName: users.displayName,
  driverStatus: drivers.status,
  driverApproved: drivers.isApproved,
};

export type JeepneyRow = {
  jeepney: typeof jeepneys.$inferSelect;
  route: typeof routes.$inferSelect | null;
  driverId: string | null;
  driverName: string | null;
  driverStatus: typeof drivers.$inferSelect.status | null;
  driverApproved: boolean | null;
};

export async function listJeepneyRows(): Promise<JeepneyRow[]> {
  return db
    .select(jeepneySelection)
    .from(jeepneys)
    .leftJoin(routes, eq(jeepneys.routeId, routes.id))
    .leftJoin(drivers, eq(drivers.jeepneyId, jeepneys.id))
    .leftJoin(users, eq(drivers.userId, users.id))
    .orderBy(asc(jeepneys.plateNo));
}

export async function findJeepneyRow(jeepneyId: string): Promise<JeepneyRow | null> {
  const [row] = await db
    .select(jeepneySelection)
    .from(jeepneys)
    .leftJoin(routes, eq(jeepneys.routeId, routes.id))
    .leftJoin(drivers, eq(drivers.jeepneyId, jeepneys.id))
    .leftJoin(users, eq(drivers.userId, users.id))
    .where(eq(jeepneys.id, jeepneyId))
    .limit(1);
  return row ?? null;
}

export async function findJeepney(jeepneyId: string) {
  const [jeepney] = await db.select().from(jeepneys).where(eq(jeepneys.id, jeepneyId)).limit(1);
  return jeepney ?? null;
}

export async function findJeepneyByPlate(plateNo: string) {
  const [jeepney] = await db
    .select()
    .from(jeepneys)
    .where(eq(jeepneys.plateNo, plateNo.trim().toUpperCase()))
    .limit(1);
  return jeepney ?? null;
}

export async function insertJeepney(values: typeof jeepneys.$inferInsert) {
  await db.insert(jeepneys).values(values);
  return findJeepney(values.id);
}

export async function updateJeepneyRow(
  jeepneyId: string,
  patch: Partial<typeof jeepneys.$inferInsert>,
) {
  if (Object.keys(patch).length === 0) return findJeepney(jeepneyId);
  await db.update(jeepneys).set(patch).where(eq(jeepneys.id, jeepneyId));
  return findJeepney(jeepneyId);
}

export async function assignDriverToJeepney(
  jeepneyId: string,
  driverId: string | null,
): Promise<void> {
  await db.transaction(async (tx) => {
    await tx.update(drivers).set({ jeepneyId: null }).where(eq(drivers.jeepneyId, jeepneyId));
    if (driverId) {
      await tx.update(drivers).set({ jeepneyId }).where(eq(drivers.id, driverId));
    }
  });
}

export async function disableJeepneyRow(jeepneyId: string): Promise<void> {
  await db.transaction(async (tx) => {
    await tx.update(drivers).set({ jeepneyId: null }).where(eq(drivers.jeepneyId, jeepneyId));
    await tx.update(jeepneys).set({ isActive: false }).where(eq(jeepneys.id, jeepneyId));
  });
}
