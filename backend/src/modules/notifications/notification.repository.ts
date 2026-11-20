import { desc, eq, inArray, isNull, and } from 'drizzle-orm';
import { db } from '../../db/client';
import { notificationTokens, notifications, users } from '../../db/schema';

export interface NotificationRowInput {
  id: string;
  userId: string;
  type: string;
  title: string;
  body: string;
  data?: Record<string, unknown> | null;
}

export async function insertNotifications(rows: NotificationRowInput[]) {
  if (rows.length === 0) return;
  await db.insert(notifications).values(
    rows.map((row) => ({
      id: row.id,
      userId: row.userId,
      type: row.type,
      title: row.title,
      body: row.body,
      data: row.data ?? null,
    })),
  );
}

export async function listNotifications(userId: string, limit = 30) {
  return db
    .select()
    .from(notifications)
    .where(eq(notifications.userId, userId))
    .orderBy(desc(notifications.createdAt))
    .limit(limit);
}

export async function markAllNotificationsRead(userId: string) {
  await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(and(eq(notifications.userId, userId), isNull(notifications.readAt)));
}

export async function upsertNotificationToken(input: {
  id: string;
  userId: string;
  expoToken: string;
  platform: 'android' | 'ios';
}) {
  await db
    .insert(notificationTokens)
    .values({
      id: input.id,
      userId: input.userId,
      expoToken: input.expoToken,
      platform: input.platform,
    })
    .onDuplicateKeyUpdate({
      set: {
        userId: input.userId,
        platform: input.platform,
        updatedAt: new Date(),
      },
    });
}

export async function deleteNotificationToken(userId: string, expoToken: string) {
  await db
    .delete(notificationTokens)
    .where(and(eq(notificationTokens.userId, userId), eq(notificationTokens.expoToken, expoToken)));
}

export async function getTokensForUsers(userIds: string[]) {
  if (userIds.length === 0) return [];
  return db
    .select()
    .from(notificationTokens)
    .where(inArray(notificationTokens.userId, userIds));
}

export async function deleteTokensByValues(tokens: string[]) {
  if (tokens.length === 0) return;
  await db.delete(notificationTokens).where(inArray(notificationTokens.expoToken, tokens));
}

export async function listAdminUserIds(): Promise<string[]> {
  const rows = await db
    .select({ id: users.id })
    .from(users)
    .where(and(eq(users.role, 'admin'), eq(users.isActive, true)));
  return rows.map((row) => row.id);
}
