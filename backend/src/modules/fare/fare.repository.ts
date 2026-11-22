import { and, eq } from 'drizzle-orm';
import { db } from '../../db/client';
import { fareRules, routeStops } from '../../db/schema';

export async function listFareRules() {
  return db.select().from(fareRules).orderBy(fareRules.createdAt);
}

export async function findFareRuleByRoute(routeId: string) {
  const [row] = await db.select().from(fareRules).where(and(eq(fareRules.routeId, routeId), eq(fareRules.isActive, true))).limit(1);
  return row ?? null;
}

export async function insertFareRule(values: typeof fareRules.$inferInsert) {
  await db.insert(fareRules).values(values);
}

export async function updateFareRule(id: string, patch: Partial<typeof fareRules.$inferInsert>) {
  if (Object.keys(patch).length === 0) return;
  await db.update(fareRules).set(patch).where(eq(fareRules.id, id));
}

export async function deleteFareRule(id: string) {
  await db.delete(fareRules).where(eq(fareRules.id, id));
}

export async function getStopSequence(routeId: string, stopId: string): Promise<number | null> {
  const [row] = await db
    .select({ sequence: routeStops.sequence })
    .from(routeStops)
    .where(and(eq(routeStops.routeId, routeId), eq(routeStops.stopId, stopId)))
    .limit(1);
  return row?.sequence ?? null;
}
