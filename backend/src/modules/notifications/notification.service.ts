import { randomUUID } from 'node:crypto';
import { Expo, type ExpoPushMessage, type ExpoPushTicket } from 'expo-server-sdk';
import { env } from '../../config/env';
import { logger } from '../../lib/logger';
import { emitToUser } from '../../realtime/emitter';
import {
  deleteTokensByValues,
  getTokensForUsers,
  insertNotifications,
  type NotificationRowInput,
} from './notification.repository';

export interface PushPayload {
  type: string;
  title: string;
  body: string;
  data?: Record<string, unknown>;
}

const expo =
  env.EXPO_PUSH_ENABLED
    ? new Expo({ accessToken: env.EXPO_ACCESS_TOKEN })
    : null;

/**
 * Best-effort push + always-persisted in-app notification. Failures never break the
 * triggering action (location ingestion, chat send, etc.).
 */
export async function sendPushToUsers(userIds: string[], payload: PushPayload): Promise<void> {
  const uniqueUserIds = [...new Set(userIds)];
  if (uniqueUserIds.length === 0) return;

  const rows: NotificationRowInput[] = uniqueUserIds.map((userId) => ({
    id: randomUUID(),
    userId,
    type: payload.type,
    title: payload.title,
    body: payload.body,
    data: payload.data ?? null,
  }));

  try {
    await insertNotifications(rows);
  } catch (error) {
    logger.error({ err: error }, 'Failed to persist in-app notifications');
  }

  for (const userId of uniqueUserIds) {
    emitToUser(userId, 'notification', payload);
  }

  if (!expo) return;

  try {
    const tokens = await getTokensForUsers(uniqueUserIds);
    const messages: ExpoPushMessage[] = tokens
      .filter((row) => Expo.isExpoPushToken(row.expoToken))
      .map((row) => ({
        to: row.expoToken,
        sound: 'default',
        title: payload.title,
        body: payload.body,
        data: payload.data ?? {},
        priority: 'high',
        channelId: 'default',
      }));

    if (messages.length === 0) return;

    const invalidTokens: string[] = [];
    const chunks = expo.chunkPushNotifications(messages);

    for (const chunk of chunks) {
      try {
        const tickets: ExpoPushTicket[] = await expo.sendPushNotificationsAsync(chunk);
        tickets.forEach((ticket, index) => {
          if (ticket.status === 'error') {
            const errorCode = ticket.details?.error;
            if (errorCode === 'DeviceNotRegistered') {
              const target = chunk[index]?.to;
              if (typeof target === 'string') invalidTokens.push(target);
            } else {
              logger.warn({ ticket, errorCode }, 'Expo push ticket error');
            }
          }
        });
      } catch (error) {
        logger.warn({ err: error }, 'Expo push chunk failed');
      }
    }

    if (invalidTokens.length > 0) await deleteTokensByValues(invalidTokens);
  } catch (error) {
    logger.warn({ err: error }, 'Push delivery failed');
  }
}
