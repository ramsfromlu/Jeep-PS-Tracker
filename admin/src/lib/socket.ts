import { io, type Socket } from 'socket.io-client';
import { authStore } from './api';

const SOCKET_URL = (import.meta.env.VITE_SOCKET_URL as string | undefined) ?? undefined;

let socket: Socket | null = null;

export function getSocket(): Socket {
  const token = authStore.access;
  if (socket) {
    socket.auth = { token };
    if (!socket.connected) socket.connect();
    return socket;
  }

  socket = io(SOCKET_URL, {
    auth: { token },
    transports: ['websocket', 'polling'],
    reconnectionAttempts: 20,
    reconnectionDelayMax: 8_000,
  });

  return socket;
}

export function closeSocket(): void {
  socket?.removeAllListeners();
  socket?.disconnect();
  socket = null;
}

export interface LocationUpdate {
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

export interface DriverStatusUpdate {
  driverId: string;
  jeepneyId: string | null;
  routeId: string | null;
  status: 'offline' | 'on_route' | 'full' | 'on_break';
  seatAvailability: number | null;
  lastSeenAt: string | null;
}
