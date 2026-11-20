import type { ConversationListRow } from './conversation.repository';

export interface CounterpartDto {
  userId: string;
  displayName: string;
  role: 'student' | 'driver';
  driverId?: string;
  plateNo?: string | null;
}

export interface ConversationDto {
  id: string;
  counterpart: CounterpartDto;
  driverId: string;
  jeepneyId: string | null;
  routeId: string | null;
  lastMessageAt: Date | null;
  lastMessagePreview: string | null;
  unreadCount: number;
  createdAt: Date;
}

export function toConversationDto(
  row: ConversationListRow,
  viewerRole: 'student' | 'driver',
): ConversationDto {
  const counterpart: CounterpartDto =
    viewerRole === 'student'
      ? {
          userId: row.counterpartUserId,
          displayName: row.counterpartName,
          role: 'driver',
          driverId: row.driverId ?? row.conversation.driverId,
          ...(row.plateNo ? { plateNo: row.plateNo } : {}),
        }
      : {
          userId: row.counterpartUserId,
          displayName: row.counterpartName,
          role: 'student',
        };

  return {
    id: row.conversation.id,
    counterpart,
    driverId: row.conversation.driverId,
    jeepneyId: row.conversation.jeepneyId,
    routeId: row.conversation.routeId,
    lastMessageAt: row.conversation.lastMessageAt,
    lastMessagePreview: row.conversation.lastMessagePreview,
    unreadCount: Number(row.unreadCount),
    createdAt: row.conversation.createdAt,
  };
}

export interface MessageDto {
  id: string;
  conversationId: string;
  senderId: string;
  body: string;
  status: 'sent' | 'delivered' | 'read';
  deliveredAt: Date | null;
  readAt: Date | null;
  createdAt: Date;
}
