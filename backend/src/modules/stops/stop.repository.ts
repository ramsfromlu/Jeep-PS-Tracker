import { and, asc, eq, inArray, isNull, like } from 'drizzle-orm';
import { db } from '../../db/client';
import { stops } from '../../db/schema';

export async function listStops(options: { activeOnly?: boolean; query?: string } = {}) {
  const conditions = [isNull(stops.deletedAt)];
  if (options.activeOnly) conditions.push(eq(stops.isActive, true));
  if (options.query?.trim()) conditions.push(like(stops.name, `%${options.query.trim()}%`));

  return db
    .select()
    .from(stops)
    .where(and(...conditions))
    .orderBy(asc(stops.name));
}

export async function findStop(stopId: string) {
  const [stop] = await db
    .select()
    .from(stops)
    .where(and(eq(stops.id, stopId), isNull(stops.deletedAt)))
    .limit(1);
  return stop ?? null;
}

export async function findStopsByIds(ids: string[]) {
  if (ids.length === 0) return [];
  return db
    .select()
    .from(stops)
    .where(and(eq(stops.isActive, true), isNull(stops.deletedAt), inArray(stops.id, ids)));
}

export async function insertStop(values: typeof stops.$inferInsert) {
  await db.insert(stops).values(values);
  return findStop(values.id);
}

export async function updateStopRow(stopId: string, patch: Partial<typeof stops.$inferInsert>) {
  if (Object.keys(patch).length === 0) return findStop(stopId);
  await db.update(stops).set(patch).where(and(eq(stops.id, stopId), isNull(stops.deletedAt)));
  return findStop(stopId);
}

