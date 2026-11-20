import { randomUUID } from 'node:crypto';
import { env } from '../../config/env';
import { forbidden, notFound, tooManyRequests } from '../../lib/errors';
import { logger } from '../../lib/logger';
import {
  emitToRoom,
  isUserConnected,
  roomForConversation,
  roomForUser,
} from '../../realtime/emitter';
import { sendPushToUsers } from '../notifications/notification.service';
import { findDriverById, findDriverByUserId } from '../drivers/driver.repository';
import type { AuthContext } from '../../types/domain';
import {
  countRecentMessages,
  findConversation,
  findConversationPair,
  insertConversation,
  insertMessage,
  listConversationsForDriver,
  listConversationsForStudent,
  listMessages,
  markMessagesDelivered,
  markMessagesRead,
} from './conversation.repository';
import {
  toConversationDto,
  type ConversationDto,
  type MessageDto,
} from './conversation.mapper';

interface ConversationAccess {
  conversation: NonNullable<Awaited<ReturnType<typeof findConversation>>>;
  driverRow: NonNullable<Awaited<ReturnType<typeof findDriverById>>>;
  otherUserId: string;
}

async function accessConversation(
  auth: AuthContext,
  conversationId: string,
): Promise<ConversationAccess> {
  const conversation = await findConversation(conversationId);
  if (!conversation) throw notFound('Conversation not found', 'CONVERSATION_NOT_FOUND');

  const driverRow = await findDriverById(conversation.driverId);
  if (!driverRow) throw notFound('Conversation driver not found', 'CONVERSATION_NOT_FOUND');

  if (auth.role === 'student') {
    if (conversation.studentId !== auth.userId) {
      throw forbidden('You are not part of this conversation', 'NOT_PARTICIPANT');
    }
    return { conversation, driverRow, otherUserId: driverRow.user.id };
  }

  if (auth.role === 'driver') {
    if (driverRow.driver.userId !== auth.userId) {
      throw forbidden('You are not part of this conversation', 'NOT_PARTICIPANT');
    }
    return { conversation, driverRow, otherUserId: conversation.studentId };
  }

  throw forbidden('Admins cannot participate in conversations', 'NOT_PARTICIPANT');
}

function messagePayload(message: MessageDto, conversationId: string, event: string) {
  return {
    message,
    conversationId,
    ...(event === 'message:new'
      ? { conversation: { id: conversationId } }
      : {}),
  };
}

export async function listForUser(auth: AuthContext): Promise<ConversationDto[]> {
  if (auth.role === 'student') {
    const rows = await listConversationsForStudent(auth.userId);
    return rows.map((row) => toConversationDto(row, 'student'));
  }
  if (auth.role === 'driver') {
    const driverRow = await findDriverByUserId(auth.userId);
    if (!driverRow) throw forbidden('Driver profile not found', 'DRIVER_PROFILE_MISSING');
    const rows = await listConversationsForDriver(driverRow.driver.id);
    return rows.map((row) => toConversationDto(row, 'driver'));
  }
  throw forbidden('Admins do not have conversations', 'NOT_PARTICIPANT');
}

export async function createForStudent(
  studentId: string,
  driverId: string,
): Promise<ConversationDto> {
  const driverRow = await findDriverById(driverId);
  if (!driverRow || !driverRow.driver.isApproved || !driverRow.user.isActive) {
    throw notFound('Driver not found', 'DRIVER_NOT_FOUND');
  }

  const existing = await findConversationPair(studentId, driverId);
  if (existing) {
    const rows = await listConversationsForStudent(studentId);
    const match = rows.find((row) => row.conversation.id === existing.id);
    if (match) return toConversationDto(match, 'student');
  }

  const id = randomUUID();
  await insertConversation({
    id,
    studentId,
    driverId,
    jeepneyId: driverRow.driver.jeepneyId,
    routeId: driverRow.jeepney?.routeId ?? null,
  });

  return {
    id,
    counterpart: {
      userId: driverRow.user.id,
      displayName: driverRow.user.displayName,
      role: 'driver',
      driverId,
      ...(driverRow.jeepney ? { plateNo: driverRow.jeepney.plateNo } : {}),
    },
    driverId,
    jeepneyId: driverRow.driver.jeepneyId,
    routeId: driverRow.jeepney?.routeId ?? null,
    lastMessageAt: null,
    lastMessagePreview: null,
    unreadCount: 0,
    createdAt: new Date(),
  };
}

export async function getMessages(
  auth: AuthContext,
  conversationId: string,
  before: Date | undefined,
  limit: number,
) {
  await accessConversation(auth, conversationId);
  const items = await listMessages({ conversationId, before, limit });
  return { items, hasMore: items.length === limit };
}

export async function sendMessage(
  auth: AuthContext,
  conversationId: string,
  rawBody: string,
  senderName: string,
) {
  const access = await accessConversation(auth, conversationId);
  const body = rawBody.trim();
  if (!body) throw forbidden('Message body cannot be empty', 'EMPTY_MESSAGE');

  const since = new Date(Date.now() - 60 * 1000);
  const recent = await countRecentMessages(auth.userId, since);
  if (recent >= env.CHAT_RATE_LIMIT_PER_MINUTE) {
    throw tooManyRequests('You are sending messages too quickly. Please wait a moment.', {
      retryAfterSeconds: 60,
    });
  }

  const now = new Date();
  const message = await insertMessage({
    id: randomUUID(),
    conversationId,
    senderId: auth.userId,
    body,
    status: 'sent',
    createdAt: now,
  });

  const dto: MessageDto = {
    id: message.id,
    conversationId: message.conversationId,
    senderId: message.senderId,
    body: message.body,
    status: message.status,
    deliveredAt: message.deliveredAt,
    readAt: message.readAt,
    createdAt: message.createdAt,
  };

  const payload = messagePayload(dto, conversationId, 'message:new');
  emitToRoom(roomForConversation(conversationId), 'message:new', payload);
  emitToRoom(roomForUser(access.conversation.studentId), 'message:new', payload);
  emitToRoom(roomForUser(access.driverRow.user.id), 'message:new', payload);

  try {
    const recipientConnected = await isUserConnected(access.otherUserId);
    if (!recipientConnected && access.otherUserId !== auth.userId) {
      await sendPushToUsers([access.otherUserId], {
        type: 'chat',
        title: senderName,
        body: body.length > 120 ? `${body.slice(0, 117)}...` : body,
        data: {
          screen: 'chat',
          conversationId,
          senderId: auth.userId,
        },
      });
    }
  } catch (error) {
    logger.warn({ err: error, conversationId }, 'Chat push notification failed');
  }

  return dto;
}

async function emitStatus(
  conversationId: string,
  access: ConversationAccess,
  messageIds: string[],
  status: 'delivered' | 'read',
) {
  if (messageIds.length === 0) return;
  const payload = {
    conversationId,
    messageIds,
    status,
    at: new Date(),
  };
  emitToRoom(roomForConversation(conversationId), 'message:status', payload);
  emitToRoom(roomForUser(access.conversation.studentId), 'message:status', payload);
  emitToRoom(roomForUser(access.driverRow.user.id), 'message:status', payload);
}

export async function markRead(auth: AuthContext, conversationId: string) {
  const access = await accessConversation(auth, conversationId);
  const ids = await markMessagesRead(conversationId, auth.userId);
  await emitStatus(conversationId, access, ids, 'read');
  return { marked: ids.length };
}

export async function markDelivered(
  auth: AuthContext,
  conversationId: string,
  messageIds: string[],
) {
  const access = await accessConversation(auth, conversationId);
  const ids = await markMessagesDelivered(conversationId, auth.userId, messageIds);
  await emitStatus(conversationId, access, ids, 'delivered');
  return { marked: ids.length };
}

export async function canJoinConversation(auth: AuthContext, conversationId: string) {
  const access = await accessConversation(auth, conversationId);
  return {
    conversationId: access.conversation.id,
    participantIds: [access.conversation.studentId, access.driverRow.user.id],
  };
}
