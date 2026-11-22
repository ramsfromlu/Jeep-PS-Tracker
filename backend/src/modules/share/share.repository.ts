import { randomUUID } from 'node:crypto';
import { and, eq, gt, isNull } from 'drizzle-orm';
import { db } from '../../db/client';
import { shareLinks, latestLocations, jeepneys, routes } from '../../db/schema';

export async function createShareLink(values: {
  studentId: string;
  jeepneyId?: string;
  routeId?: string;
  expiresInMinutes: number;
}) {
  const id = randomUUID();
  const token = randomUUID().replace(/-/g, '') + randomUUID().replace(/-/g, '').slice(0, 32);
  const expiresAt = new Date(Date.now() + values.expiresInMinutes * 60 * 1000);
  await db.insert(shareLinks).values({
    id,
    token,
    studentId: values.studentId,
    jeepneyId: values.jeepneyId ?? null,
    routeId: values.routeId ?? null,
    expiresAt,
  });
  return { id, token, expiresAt: expiresAt.toISOString() };
}

export async function findShareLink(token: string) {
  const [row] = await db
    .select()
    .from(shareLinks)
    .where(
      and(
        eq(shareLinks.token, token),
        isNull(shareLinks.revokedAt),
        gt(shareLinks.expiresAt, new Date()),
      ),
    )
    .limit(1);
  return row ?? null;
}

export async function revokeShareLink(studentId: string, id: string) {
  await db
    .update(shareLinks)
    .set({ revokedAt: new Date() })
    .where(and(eq(shareLinks.id, id), eq(shareLinks.studentId, studentId)));
}

export async function getSharedJeepData(jeepneyId: string) {
  const [loc] = await db
    .select()
    .from(latestLocations)
    .where(eq(latestLocations.jeepneyId, jeepneyId))
    .limit(1);
  const [jeepney] = await db.select().from(jeepneys).where(eq(jeepneys.id, jeepneyId)).limit(1);
  const route = jeepney?.routeId
    ? (await db.select().from(routes).where(eq(routes.id, jeepney.routeId)).limit(1))[0]
    : null;
  return { location: loc ?? null, jeepney: jeepney ?? null, route: route ?? null };
}

export async function listStudentShareLinks(studentId: string) {
  return db.select().from(shareLinks).where(eq(shareLinks.studentId, studentId));
}
