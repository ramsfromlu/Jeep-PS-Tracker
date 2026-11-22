import { and, desc, eq } from 'drizzle-orm';
import { db } from '../../db/client';
import { jeepneys, lostFound, routes, users } from '../../db/schema';

const selection = {
  item: lostFound,
  reporterName: users.displayName,
  routeName: routes.name,
  routeCode: routes.code,
  plateNo: jeepneys.plateNo,
};

export type LostFoundRow = {
  item: typeof lostFound.$inferSelect;
  reporterName: string | null;
  routeName: string | null;
  routeCode: string | null;
  plateNo: string | null;
};

export interface LostFoundDto {
  id: string;
  reporterId: string;
  reporterName: string | null;
  routeId: string | null;
  routeName: string | null;
  routeCode: string | null;
  jeepneyId: string | null;
  plateNo: string | null;
  description: string;
  status: 'open' | 'claimed' | 'closed';
  response: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export function toLostFoundDto(row: LostFoundRow): LostFoundDto {
  return {
    id: row.item.id,
    reporterId: row.item.reporterId,
    reporterName: row.reporterName,
    routeId: row.item.routeId,
    routeName: row.routeName,
    routeCode: row.routeCode,
    jeepneyId: row.item.jeepneyId,
    plateNo: row.plateNo,
    description: row.item.description,
    status: row.item.status,
    response: row.item.response,
    createdAt: row.item.createdAt,
    updatedAt: row.item.updatedAt,
  };
}

export async function insertLostFound(values: typeof lostFound.$inferInsert) {
  await db.insert(lostFound).values(values);
}

export async function findLostFound(id: string): Promise<LostFoundRow | null> {
  const [row] = await db
    .select(selection)
    .from(lostFound)
    .innerJoin(users, eq(lostFound.reporterId, users.id))
    .leftJoin(routes, eq(lostFound.routeId, routes.id))
    .leftJoin(jeepneys, eq(lostFound.jeepneyId, jeepneys.id))
    .where(eq(lostFound.id, id))
    .limit(1);
  return row ?? null;
}

export async function listLostFound(options: {
  reporterId?: string;
  status?: 'open' | 'claimed' | 'closed';
  limit?: number;
}): Promise<LostFoundRow[]> {
  const conditions = [];
  if (options.reporterId) conditions.push(eq(lostFound.reporterId, options.reporterId));
  if (options.status) conditions.push(eq(lostFound.status, options.status));

  return db
    .select(selection)
    .from(lostFound)
    .innerJoin(users, eq(lostFound.reporterId, users.id))
    .leftJoin(routes, eq(lostFound.routeId, routes.id))
    .leftJoin(jeepneys, eq(lostFound.jeepneyId, jeepneys.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(lostFound.createdAt))
    .limit(options.limit ?? 100);
}

export async function updateLostFound(id: string, patch: Partial<typeof lostFound.$inferInsert>) {
  if (Object.keys(patch).length === 0) return;
  await db.update(lostFound).set(patch).where(eq(lostFound.id, id));
}
