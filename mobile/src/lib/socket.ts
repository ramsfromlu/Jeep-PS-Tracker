import { io, type Socket } from 'socket.io-client';
import { SOCKET_URL } from '../config';
import { getAccessToken, refreshAccessToken } from './api';
import type { Conversation, DriverStatus, Message, MessageStatusPayload } from '../types/api';

export interface LocationUpdatePayload {
  jeepneyId: string;
  driverId: string;
  routeId: string | null;
  lat: number;
  lng: number;
  speed: number | null;
  heading: number | null;
  accuracy: number | null;
  recordedAt: string;
  receivedAt: string;
}

export interface DriverStatusPayload {
  driverId: string;
  jeepneyId: string | null;
  routeId: string | null;
  status: DriverStatus;
  seatAvailability: number | null;
  lastSeenAt: string | null;
}

export interface JeepneyOfflinePayload {
  jeepneyId: string;
  driverId: string;
  routeId: string | null;
  lastSeenAt: string | null;
}

export interface RouteDutyPayload {
  routeId: string;
  driverId: string;
  jeepneyId: string;
  status: DriverStatus;
}

export interface SosPayload {
  id: string;
  driverId: string;
  driverName: string;
  jeepneyId: string;
  plateNo: string;
  lat: number | null;
  lng: number | null;
  message: string | null;
  createdAt: string;
}

export interface TypingPayload {
  conversationId: string;
  userId: string;
  isTyping: boolean;
}

export interface NotificationPayload {
  type: string;
  title: string;
  body: string;
  data?: Record<string, unknown>;
}

export interface ServerToClientEvents {
  'location:update': (payload: LocationUpdatePayload) => void;
  'driver:status': (payload: DriverStatusPayload) => void;
  'jeepney:offline': (payload: JeepneyOfflinePayload) => void;
  'route:duty': (payload: RouteDutyPayload) => void;
  'message:new': (payload: { message: Message; conversation?: Conversation }) => void;
  'message:status': (payload: MessageStatusPayload) => void;
  'chat:typing': (payload: TypingPayload) => void;
  'sos:alert': (payload: SosPayload) => void;
  'sos:update': (payload: { id: string; status: string }) => void;
  'report:new': (payload: { id: string; category: string; createdAt: string }) => void;
  notification: (payload: NotificationPayload) => void;
}

interface ClientToServerEvents {
  'route:subscribe': (
    payload: { routeId: string },
    ack?: (response: { ok: boolean; snapshot?: LocationUpdatePayload[] }) => void,
  ) => void;
  'route:unsubscribe': (payload: { routeId: string }) => void;
  'jeepney:subscribe': (payload: { jeepneyId: string }) => void;
  'conversation:subscribe': (payload: { conversationId: string }) => void;
  'chat:typing': (payload: { conversationId: string; isTyping: boolean }) => void;
  'message:delivered': (payload: { conversationId: string; messageIds: string[] }) => void;
  'message:read': (payload: { conversationId: string }) => void;
}

export type AppSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

let socket: AppSocket | null = null;
let refreshing = false;

export function getSocket(): AppSocket {
  if (socket) return socket;
  socket = io(SOCKET_URL, {
    autoConnect: false,
    transports: ['websocket'],
    auth: { token: getAccessToken() ?? '' },
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 8000,
  });

  socket.on('connect_error', (error) => {
    if (refreshing) return;
    const message = error.message ?? '';
    if (!message.includes('UNAUTHORIZED')) return;
    refreshing = true;
    void refreshAccessToken()
      .then((ok) => {
        if (!ok || !socket) return;
        socket.auth = { token: getAccessToken() ?? '' };
        socket.connect();
      })
      .finally(() => {
        refreshing = false;
      });
  });

  return socket;
}

export function connectSocket(): AppSocket {
  const instance = getSocket();
  instance.auth = { token: getAccessToken() ?? '' };
  if (!instance.connected) instance.connect();
  return instance;
}

export function disconnectSocket(): void {
  if (!socket) return;
  socket.removeAllListeners();
  socket.disconnect();
  socket = null;
  refreshing = false;
}


