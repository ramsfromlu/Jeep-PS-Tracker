import { randomUUID } from 'node:crypto';
import { and, desc, eq, gt, lte } from 'drizzle-orm';
import { db } from '../../db/client';
import { announcements, announcementReads, routes } from '../../db/schema';

export async function listActive(now = new Date()) {
  return db
    .select({ announcement: announcements, route: routes })
    .from(announcements)
    .leftJoin(routes, eq(announcements.routeId, routes.id))
    .where(
      and(
        eq(announcements.isActive, true),
        lte(announcements.startsAt, now),
        gt(announcements.endsAt, now),
      ),
    )
    .orderBy(desc(announcements.createdAt));
}

export async function listAll() {
  return db
    .select({ announcement: announcements, route: routes })
    .from(announcements)
    .leftJoin(routes, eq(announcements.routeId, routes.id))
    .orderBy(desc(announcements.createdAt));
}

export async function findAnnouncement(id: string) {
  const [row] = await db
    .select({ announcement: announcements, route: routes })
    .from(announcements)
    .leftJoin(routes, eq(announcements.routeId, routes.id))
    .where(eq(announcements.id, id))
    .limit(1);
  return row ?? null;
}

export async function insertAnnouncement(values: typeof announcements.$inferInsert) {
  await db.insert(announcements).values(values);
}

export async function updateAnnouncement(id: string, patch: Partial<typeof announcements.$inferInsert>) {
  if (Object.keys(patch).length === 0) return findAnnouncement(id);
  await db.update(announcements).set(patch).where(eq(announcements.id, id));
  return findAnnouncement(id);
}

export async function deleteAnnouncement(id: string) {
  await db.delete(announcements).where(eq(announcements.id, id));
}

export async function markRead(announcementId: string, userId: string) {
  await db
    .insert(announcementReads)
    .values({ id: randomUUID(), announcementId, userId, readAt: new Date() })
    .onDuplicateKeyUpdate({ set: { readAt: new Date() } });
}

export async function getReadIds(userId: string) {
  const rows = await db
    .select({ announcementId: announcementReads.announcementId })
    .from(announcementReads)
    .where(eq(announcementReads.userId, userId));
  return new Set(rows.map((r) => r.announcementId));
}
