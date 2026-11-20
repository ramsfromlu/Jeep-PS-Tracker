import type { Server } from 'socket.io';

let io: Server | null = null;

export const roomForUser = (userId: string) => `user:${userId}`;
export const roomForRoute = (routeId: string) => `route:${routeId}`;
export const roomForJeepney = (jeepneyId: string) => `jeepney:${jeepneyId}`;
export const roomForConversation = (conversationId: string) => `conversation:${conversationId}`;
export const ADMIN_LIVE_ROOM = 'admin:live';

export function setSocketServer(server: Server): void {
  io = server;
}

export function getSocketServer(): Server {
  if (!io) throw new Error('Socket.IO server has not been initialised');
  return io;
}

export function emitToRoom(room: string, event: string, payload: unknown): void {
  io?.to(room).emit(event, payload);
}

export function emitToUser(userId: string, event: string, payload: unknown): void {
  emitToRoom(roomForUser(userId), event, payload);
}

export function emitToAdmins(event: string, payload: unknown): void {
  emitToRoom(ADMIN_LIVE_ROOM, event, payload);
}

export async function isUserConnected(userId: string): Promise<boolean> {
  if (!io) return false;
  const sockets = await io.in(roomForUser(userId)).fetchSockets();
  return sockets.length > 0;
}
