import { and, count, desc, eq, gte, inArray, lt, ne, sql } from 'drizzle-orm';
import { db } from '../../db/client';
import {
  conversations,
  drivers,
  jeepneys,
  messages,
  routes,
  users,
} from '../../db/schema';

export interface ConversationListRow {
  conversation: typeof conversations.$inferSelect;
  counterpartUserId: string;
  counterpartName: string;
  driverId: string | null;
  plateNo: string | null;
  routeCode: string | null;
  routeName: string | null;
  routeColor: string | null;
  unreadCount: number | string;
}

const unreadCountSql = (viewerId: string) =>
  sql<number>`(SELECT COUNT(*) FROM messages m WHERE m.conversation_id = ${conversations.id} AND m.sender_id <> ${viewerId} AND m.status <> 'read')`;

const commonSelection = (viewerId: string) => ({
  conversation: conversations,
  counterpartName: users.displayName,
  counterpartUserId: users.id,
  driverId: drivers.id,
  plateNo: jeepneys.plateNo,
  routeCode: routes.code,
  routeName: routes.name,
  routeColor: routes.color,
  unreadCount: unreadCountSql(viewerId),
});

export async function listConversationsForStudent(studentId: string): Promise<ConversationListRow[]> {
  const rows = await db
    .select(commonSelection(studentId))
    .from(conversations)
    .innerJoin(drivers, eq(conversations.driverId, drivers.id))
    .innerJoin(users, eq(drivers.userId, users.id))
    .leftJoin(jeepneys, eq(conversations.jeepneyId, jeepneys.id))
    .leftJoin(routes, eq(conversations.routeId, routes.id))
    .where(eq(conversations.studentId, studentId))
    .orderBy(desc(conversations.lastMessageAt));

  return rows;
}

export async function listConversationsForDriver(driverId: string): Promise<ConversationListRow[]> {
  const rows = await db
    .select(commonSelection(driverId))
    .from(conversations)
    .innerJoin(users, eq(conversations.studentId, users.id))
    .innerJoin(drivers, eq(conversations.driverId, drivers.id))
    .leftJoin(jeepneys, eq(conversations.jeepneyId, jeepneys.id))
    .leftJoin(routes, eq(conversations.routeId, routes.id))
    .where(eq(conversations.driverId, driverId))
    .orderBy(desc(conversations.lastMessageAt));

  return rows;
}

export async function findConversation(conversationId: string) {
  const [row] = await db
    .select()
    .from(conversations)
    .where(eq(conversations.id, conversationId))
    .limit(1);
  return row ?? null;
}

export async function findConversationPair(studentId: string, driverId: string) {
  const [row] = await db
    .select()
    .from(conversations)
    .where(and(eq(conversations.studentId, studentId), eq(conversations.driverId, driverId)))
    .limit(1);
  return row ?? null;
}

export async function insertConversation(values: typeof conversations.$inferInsert) {
  await db.insert(conversations).values(values);
  return findConversation(values.id);
}

export async function listMessages(input: {
  conversationId: string;
  before?: Date;
  limit: number;
}) {
  const conditions = [eq(messages.conversationId, input.conversationId)];
  if (input.before) conditions.push(lt(messages.createdAt, input.before));

  const rows = await db
    .select()
    .from(messages)
    .where(and(...conditions))
    .orderBy(desc(messages.createdAt))
    .limit(input.limit);

  return rows.reverse();
}

export async function insertMessage(values: typeof messages.$inferInsert) {
  await db.insert(messages).values(values);
  await db
    .update(conversations)
    .set({
      lastMessageAt: values.createdAt ?? new Date(),
      lastMessagePreview: values.body.slice(0, 160),
    })
    .where(eq(conversations.id, values.conversationId));

  const [message] = await db.select().from(messages).where(eq(messages.id, values.id)).limit(1);
  return message!;
}

export async function countRecentMessages(senderId: string, since: Date): Promise<number> {
  const [row] = await db
    .select({ total: count() })
    .from(messages)
    .where(and(eq(messages.senderId, senderId), gte(messages.createdAt, since)));
  return Number(row?.total ?? 0);
}

export async function markMessagesRead(conversationId: string, readerUserId: string) {
  return db.transaction(async (tx) => {
    const rows = await tx
      .select({ id: messages.id })
      .from(messages)
      .where(
        and(
          eq(messages.conversationId, conversationId),
          ne(messages.senderId, readerUserId),
          ne(messages.status, 'read'),
        ),
      );

    if (rows.length > 0) {
      const at = new Date();
      await tx
        .update(messages)
        .set({ status: 'read', readAt: at, deliveredAt: sql`COALESCE(${messages.deliveredAt}, ${at})` })
        .where(inArray(messages.id, rows.map((row) => row.id)));
    }

    return rows.map((row) => row.id);
  });
}

export async function markMessagesDelivered(
  conversationId: string,
  readerUserId: string,
  messageIds: string[],
) {
  if (messageIds.length === 0) return [];
  const rows = await db
    .select({ id: messages.id })
    .from(messages)
    .where(
      and(
        eq(messages.conversationId, conversationId),
        ne(messages.senderId, readerUserId),
        eq(messages.status, 'sent'),
        inArray(messages.id, messageIds),
      ),
    );

  if (rows.length === 0) return [];
  const at = new Date();
  await db
    .update(messages)
    .set({ status: 'delivered', deliveredAt: at })
    .where(inArray(messages.id, rows.map((row) => row.id)));

  return rows.map((row) => row.id);
}

export async function markAllConversationMessagesReadForUser(userId: string) {
  const rows = await db
    .select({ id: messages.id, conversationId: messages.conversationId })
    .from(messages)
    .innerJoin(conversations, eq(messages.conversationId, conversations.id))
    .where(
      and(
        ne(messages.senderId, userId),
        ne(messages.status, 'read'),
        eq(conversations.studentId, userId),
      ),
    );

  if (rows.length > 0) {
    await db
      .update(messages)
      .set({ status: 'read', readAt: new Date() })
      .where(inArray(messages.id, rows.map((row) => row.id)));
  }
  return rows;
}
