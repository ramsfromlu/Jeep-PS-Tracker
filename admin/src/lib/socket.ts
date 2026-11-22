import { io, type Socket } from 'socket.io-client';
import { authStore } from './api';

const SOCKET_URL = (import.meta.env.VITE_SOCKET_URL as string | undefined) ?? undefined;

let socket: Socket | null = null;

export function getSocket(): Socket {
  const token = authStore.access;
  if (socket) {
    if (token) socket.auth = { token };
    // Only reconnect once a token exists; avoids an unauthorized connect attempt
    // during the login transition and needless socket churn in StrictMode.
    if (token && !socket.connected) socket.connect();
    return socket;
  }

  // WebSocket-only: the admin runs behind Vite's WS proxy in dev, and Socket.IO's
  // long-polling upgrade aborts the pending HTTP request, which surfaces as
  // "ws proxy socket error: write ECONNABORTED" in the Vite console.
  socket = io(SOCKET_URL, {
    auth: token ? { token } : {},
    transports: ['websocket'],
    autoConnect: Boolean(token),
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
