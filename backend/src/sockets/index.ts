import type { Server as HttpServer } from 'node:http';
import { Server, type Socket } from 'socket.io';
import { env } from '../config/env';
import { isAppError } from '../lib/errors';
import { logger } from '../lib/logger';
import { verifyAccessToken } from '../lib/tokens';
import { findUserById } from '../modules/auth/auth.repository';
import { findDriverByUserId } from '../modules/drivers/driver.repository';
import { getRouteLive, ingestPoint } from '../modules/locations/location.service';
import { locationPointSchema } from '../modules/locations/location.schemas';
import {
  canJoinConversation,
  markDelivered,
  markRead,
} from '../modules/conversations/conversation.service';
import { getSocketServer, roomForConversation, roomForJeepney, roomForRoute, roomForUser, ADMIN_LIVE_ROOM, setSocketServer } from '../realtime/emitter';
import type { UserRole } from '../types/domain';
import {
  socketConversationSchema,
  socketDeliveredSchema,
  socketJeepneySubscriptionSchema,
  socketRouteSubscriptionSchema,
  socketTypingSchema,
} from './socket.schemas';

interface SocketAuthData {
  userId: string;
  role: UserRole;
  displayName: string;
  driverId?: string;
}

type Ack = (response: unknown) => void;

function fail(ack: Ack | undefined, error: unknown): void {
  if (typeof ack !== 'function') return;
  if (isAppError(error)) {
    ack({ ok: false, error: { code: error.code, message: error.message } });
    return;
  }
  ack({ ok: false, error: { code: 'SOCKET_ERROR', message: 'Request failed' } });
}

function authToken(socket: Socket): string | null {
  const auth = socket.handshake.auth as { token?: unknown } | undefined;
  if (auth && typeof auth.token === 'string' && auth.token.length > 0) return auth.token;
  const header = socket.handshake.headers.authorization;
  if (typeof header === 'string' && header.startsWith('Bearer ')) return header.slice(7);
  return null;
}

export function initSockets(httpServer: HttpServer): Server {
  const io = new Server(httpServer, {
    cors: {
      origin: (origin, callback) => callback(null, !origin || env.CORS_ORIGINS.includes(origin)),
      methods: ['GET', 'POST'],
    },
    transports: ['websocket', 'polling'],
    pingInterval: 20_000,
    pingTimeout: 25_000,
    maxHttpBufferSize: 1e6,
  });

  io.use(async (socket, next) => {
    try {
      const token = authToken(socket);
      if (!token) return next(new Error('UNAUTHORIZED'));

      const verified = verifyAccessToken(token);
      const user = await findUserById(verified.userId);
      if (!user || !user.isActive) return next(new Error('UNAUTHORIZED'));

      const data: SocketAuthData = {
        userId: user.id,
        role: user.role,
        displayName: user.displayName,
      };

      if (user.role === 'driver') {
        const driverRow = await findDriverByUserId(user.id);
        if (!driverRow) return next(new Error('DRIVER_PROFILE_MISSING'));
        data.driverId = driverRow.driver.id;
      }

      socket.data = data;
      next();
    } catch {
      next(new Error('UNAUTHORIZED'));
    }
  });

  io.on('connection', (socket) => {
    const data = socket.data as SocketAuthData;
    void socket.join(roomForUser(data.userId));
    if (data.role === 'admin') void socket.join(ADMIN_LIVE_ROOM);
    logger.debug({ userId: data.userId, role: data.role }, 'Socket connected');

    socket.on('route:subscribe', async (payload: unknown, ack?: Ack) => {
      try {
        const input = socketRouteSubscriptionSchema.parse(payload);
        const snapshot = await getRouteLive(input.routeId, input.stopId);
        await socket.join(roomForRoute(input.routeId));
        ack?.({ ok: true, route: snapshot.route, jeepneys: snapshot.jeepneys, typicalTrip: snapshot.typicalTrip });
      } catch (error) {
        fail(ack, error);
      }
    });

    socket.on('route:unsubscribe', async (payload: unknown, ack?: Ack) => {
      try {
        const input = socketRouteSubscriptionSchema.parse(payload);
        await socket.leave(roomForRoute(input.routeId));
        ack?.({ ok: true });
      } catch (error) {
        fail(ack, error);
      }
    });

    socket.on('jeepney:subscribe', async (payload: unknown, ack?: Ack) => {
      try {
        const input = socketJeepneySubscriptionSchema.parse(payload);
        await socket.join(roomForJeepney(input.jeepneyId));
        ack?.({ ok: true });
      } catch (error) {
        fail(ack, error);
      }
    });

    socket.on('conversation:subscribe', async (payload: unknown, ack?: Ack) => {
      try {
        const input = socketConversationSchema.parse(payload);
        const access = await canJoinConversation(
          { userId: data.userId, role: data.role },
          input.conversationId,
        );
        await socket.join(roomForConversation(input.conversationId));
        ack?.({ ok: true, participantIds: access.participantIds });
      } catch (error) {
        fail(ack, error);
      }
    });

    socket.on('location:push', async (payload: unknown, ack?: Ack) => {
      try {
        if (data.role !== 'driver') {
          ack?.({ ok: false, error: { code: 'FORBIDDEN', message: 'Only drivers can push location' } });
          return;
        }
        const input = locationPointSchema.parse(payload);
        const result = await ingestPoint(data.userId, input);
        ack?.({ ok: true, ...result });
      } catch (error) {
        fail(ack, error);
      }
    });

    socket.on('chat:typing', async (payload: unknown, ack?: Ack) => {
      try {
        const input = socketTypingSchema.parse(payload);
        await canJoinConversation({ userId: data.userId, role: data.role }, input.conversationId);
        socket.to(roomForConversation(input.conversationId)).emit('chat:typing', {
          conversationId: input.conversationId,
          userId: data.userId,
          isTyping: input.isTyping,
        });
        ack?.({ ok: true });
      } catch (error) {
        fail(ack, error);
      }
    });

    socket.on('message:delivered', async (payload: unknown, ack?: Ack) => {
      try {
        const input = socketDeliveredSchema.parse(payload);
        const result = await markDelivered(
          { userId: data.userId, role: data.role },
          input.conversationId,
          input.messageIds,
        );
        ack?.({ ok: true, ...result });
      } catch (error) {
        fail(ack, error);
      }
    });

    socket.on('message:read', async (payload: unknown, ack?: Ack) => {
      try {
        const input = socketConversationSchema.parse(payload);
        const result = await markRead({ userId: data.userId, role: data.role }, input.conversationId);
        ack?.({ ok: true, ...result });
      } catch (error) {
        fail(ack, error);
      }
    });

    socket.on('disconnect', (reason) => {
      logger.debug({ userId: data.userId, reason }, 'Socket disconnected');
    });
  });

  setSocketServer(io);
  return io;
}

export { getSocketServer };
