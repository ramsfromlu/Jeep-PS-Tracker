import { API_BASE_URL } from '../config';
import { deleteSecret, getSecret, setSecret, storageKeys } from './storage';
import type {
  Announcement,
  AppNotification,
  AuthSession,
  Conversation,
  Driver,
  DriverDaySummary,
  DriverMe,
  FavoriteItem,
  LiveJeepney,
  LostFoundItem,
  Message,
  MessageList,
  NearbyResult,
  NotificationList,
  Paginated,
  Report,
  Route,
  RouteLive,
  RouteSubscription,
  SessionMe,
  SosAlert,
  Stop,
  StopAlert,
  Trip,
} from '../types/api';
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    if (details !== undefined) this.details = details;
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  auth?: boolean;
}

type UnauthorizedHandler = () => void;

let onUnauthorized: UnauthorizedHandler | null = null;
let accessToken: string | null = null;
let refreshToken: string | null = null;
let hydrated = false;
let hydratePromise: Promise<void> | null = null;
let refreshPromise: Promise<boolean> | null = null;

export function setUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  onUnauthorized = handler;
}

export function getAccessToken(): string | null {
  return accessToken;
}

export function getRefreshToken(): string | null {
  return refreshToken;
}

export async function hydrateSession(): Promise<void> {
  if (hydrated) return;
  if (!hydratePromise) {
    hydratePromise = (async () => {
      const [access, refresh] = await Promise.all([
        getSecret(storageKeys.accessToken),
        getSecret(storageKeys.refreshToken),
      ]);
      accessToken = access;
      refreshToken = refresh;
      hydrated = true;
    })().finally(() => {
      hydratePromise = null;
    });
  }
  await hydratePromise;
}

export async function saveSession(session: {
  accessToken: string;
  refreshToken: string;
}): Promise<void> {
  accessToken = session.accessToken;
  refreshToken = session.refreshToken;
  hydrated = true;
  await Promise.all([
    setSecret(storageKeys.accessToken, session.accessToken),
    setSecret(storageKeys.refreshToken, session.refreshToken),
  ]);
}

export async function clearSession(): Promise<void> {
  accessToken = null;
  refreshToken = null;
  hydrated = true;
  await Promise.all([
    deleteSecret(storageKeys.accessToken),
    deleteSecret(storageKeys.refreshToken),
  ]);
}

async function parseError(response: Response): Promise<ApiError> {
  const fallback = new ApiError(response.status, 'HTTP_ERROR', `Request failed (${response.status})`);
  try {
    const payload = (await response.json()) as {
      error?: { code?: string; message?: string; details?: unknown };
    };
    const error = payload.error;
    if (error?.code && error.message) {
      return new ApiError(response.status, error.code, error.message, error.details);
    }
  } catch {
    // Non-JSON body, keep the fallback.
  }
  return fallback;
}

async function performRefresh(): Promise<boolean> {
  await hydrateSession();
  if (!refreshToken) return false;
  try {
    const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });
    if (!response.ok) return false;
    const payload = (await response.json()) as { data?: AuthSession };
    const session = payload.data;
    if (!session) return false;
    await saveSession(session);
    return true;
  } catch {
    return false;
  }
}

export async function refreshAccessToken(): Promise<boolean> {
  if (!refreshPromise) {
    refreshPromise = performRefresh().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  await hydrateSession();

  const send = async (token: string | null): Promise<Response> => {
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (options.body !== undefined) headers['Content-Type'] = 'application/json';
    if (options.auth !== false && token) headers.Authorization = `Bearer ${token}`;
    try {
      return await fetch(`${API_BASE_URL}${path}`, {
        method: options.method ?? 'GET',
        headers,
        body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      });
    } catch {
      throw new ApiError(0, 'NETWORK_ERROR', 'No connection. Check your internet and try again.');
    }
  };

  let response = await send(accessToken);
  if (response.status === 401 && options.auth !== false && refreshToken) {
    const refreshed = await refreshAccessToken();
    if (refreshed) {
      response = await send(accessToken);
    } else {
      await clearSession();
      onUnauthorized?.();
    }
  }

  if (!response.ok) throw await parseError(response);
  if (response.status === 204) return undefined as T;

  const payload = (await response.json()) as { data?: T };
  if (payload.data === undefined) {
    throw new ApiError(response.status, 'INVALID_RESPONSE', 'The server returned an empty response.');
  }
  return payload.data;
}

function qs(params: Record<string, string | number | boolean | undefined | null>): string {
  const entries = Object.entries(params).filter(
    (entry): entry is [string, string | number | boolean] => entry[1] !== undefined && entry[1] !== null,
  );
  if (entries.length === 0) return '';
  return `?${entries.map(([key, value]) => `${key}=${encodeURIComponent(String(value))}`).join('&')}`;
}

interface RawNotification {
  id: string;
  userId?: string;
  type: string;
  title: string;
  body: string;
  data: Record<string, unknown> | null;
  readAt: string | null;
  createdAt: string;
}

function toNotification(raw: RawNotification): AppNotification {
  return {
    id: raw.id,
    type: raw.type,
    title: raw.title,
    body: raw.body,
    data: raw.data,
    readAt: raw.readAt,
    isRead: Boolean(raw.readAt),
    createdAt: raw.createdAt,
  };
}

export interface RegisterInput {
  email: string;
  password: string;
  displayName: string;
  phone?: string;
  role: 'student' | 'driver';
  licenseNo?: string;
}

export interface LocationPointInput {
  lat: number;
  lng: number;
  speed?: number | null;
  heading?: number | null;
  accuracy?: number | null;
  recordedAt?: string;
}

export interface BatchLocationInput extends LocationPointInput {
  clientId?: string;
}

export const api = {
  auth: {
    login: (email: string, password: string) =>
      request<AuthSession>('/auth/login', {
        method: 'POST',
        auth: false,
        body: { email: email.trim().toLowerCase(), password },
      }),
    register: (input: RegisterInput) =>
      request<AuthSession>('/auth/register', { method: 'POST', auth: false, body: input }),
    logout: async () => {
      if (refreshToken) {
        try {
          await request<unknown>('/auth/logout', {
            method: 'POST',
            body: { refreshToken },
          });
        } catch {
          // Revocation is best-effort; the local session is cleared either way.
        }
      }
      await clearSession();
    },
    me: () => request<SessionMe>('/auth/me'),
    updateMe: (input: { displayName?: string; phone?: string | null }) =>
      request<{ user: SessionMe['user']; driver: Driver | null }>('/auth/me', {
        method: 'PATCH',
        body: input,
      }),
  },
  routes: {
    list: () => request<Route[]>('/routes?active=true'),
    get: (routeId: string) => request<Route>(`/routes/${routeId}`),
    live: (routeId: string, stopId?: string) =>
      request<RouteLive>(`/routes/${routeId}/live${qs({ stopId })}`),
  },
  stops: {
    list: (query?: string) => request<Stop[]>(`/stops${qs({ q: query })}`),
  },
  locations: {
    live: (routeId?: string) => request<LiveJeepney[]>(`/locations/live${qs({ routeId })}`),
    nearest: (input: { lat: number; lng: number; routeId?: string; stopId?: string; limit?: number }) =>
      request<NearbyResult>(
        `/locations/nearest${qs({
          lat: input.lat,
          lng: input.lng,
          routeId: input.routeId,
          stopId: input.stopId,
          limit: input.limit,
        })}`,
      ),
    batch: (points: BatchLocationInput[]) =>
      request<{ accepted: number; rejected: number }>('/locations/batch', {
        method: 'POST',
        body: { points },
      }),
  },
  drivers: {
    me: () => request<DriverMe>('/drivers/me'),
    update: (input: { licenseNo?: string; seatAvailability?: number | null }) =>
      request<DriverMe>('/drivers/me', { method: 'PATCH', body: input }),
    duty: (input: {
      status: 'on_route' | 'full' | 'on_break' | 'offline';
      jeepneyId?: string;
      seatAvailability?: number | null;
    }) => request<DriverMe>('/drivers/me/duty', { method: 'POST', body: input }),
    trips: (page = 1, pageSize = 20) =>
      request<{ items: Trip[]; total: number }>(
        `/drivers/me/trips${qs({ page, pageSize })}`,
      ),
    publicDriver: (driverId: string) => request<Driver>(`/drivers/${driverId}`),
    unreadCount: () => request<{ count: number }>('/drivers/me/messages/count'),
    summary: (date?: string) =>
      request<DriverDaySummary>(`/drivers/me/summary${date ? `?date=${date}` : ''}`),
  },
  conversations: {
    list: () => request<Conversation[]>('/conversations'),
    create: (driverId: string) =>
      request<Conversation>('/conversations', { method: 'POST', body: { driverId } }),
    messages: (conversationId: string, before?: string, limit = 40) =>
      request<MessageList>(
        `/conversations/${conversationId}/messages${qs({ before, limit })}`,
      ),
    send: (conversationId: string, body: string) =>
      request<Message>(`/conversations/${conversationId}/messages`, {
        method: 'POST',
        body: { body },
      }),
    read: (conversationId: string) =>
      request<{ ok: boolean }>(`/conversations/${conversationId}/read`, { method: 'POST' }),
    delivered: (conversationId: string, messageIds: string[]) =>
      request<{ ok: boolean }>(`/conversations/${conversationId}/delivered`, {
        method: 'POST',
        body: { messageIds },
      }),
  },
  favorites: {
    list: () => request<FavoriteItem[]>('/favorites'),
    add: (input: { routeId?: string; jeepneyId?: string }) =>
      request<FavoriteItem[]>('/favorites', { method: 'POST', body: input }),
    remove: (favoriteId: string) =>
      request<FavoriteItem[]>(`/favorites/${favoriteId}`, { method: 'DELETE' }),
  },
  alerts: {
    stopAlerts: () => request<StopAlert[]>('/alerts/stops'),
    addStopAlert: (input: { routeId: string; stopId: string; radiusMeters?: number }) =>
      request<StopAlert[]>('/alerts/stops', { method: 'POST', body: input }),
    removeStopAlert: (alertId: string) =>
      request<StopAlert[]>(`/alerts/stops/${alertId}`, { method: 'DELETE' }),
    subscriptions: () => request<RouteSubscription[]>('/subscriptions/routes'),
    subscribe: (routeId: string, notifyOnDuty = true) =>
      request<RouteSubscription[]>('/subscriptions/routes', {
        method: 'POST',
        body: { routeId, notifyOnDuty },
      }),
    unsubscribe: (routeId: string) =>
      request<RouteSubscription[]>(`/subscriptions/routes/${routeId}`, { method: 'DELETE' }),
  },
  notifications: {
    list: async () => {
      const result = await request<NotificationList>('/notifications');
      return { items: result.items.map((item) => toNotification(item as unknown as RawNotification)) };
    },
    markAllRead: () => request<{ ok: boolean }>('/notifications/read', { method: 'POST' }),
    registerToken: (token: string, platform: 'android' | 'ios') =>
      request<{ ok: boolean }>('/notifications/token', { method: 'POST', body: { token, platform } }),
    removeToken: (token: string) =>
      request<void>('/notifications/token', { method: 'DELETE', body: { token } }),
  },
  reports: {
    create: (input: {
      driverId?: string;
      jeepneyId?: string;
      category: 'driver_behavior' | 'overcharging' | 'no_show' | 'app_issue' | 'other';
      description: string;
    }) => request<Report>('/reports', { method: 'POST', body: input }),
    mine: () => request<Report[]>('/reports/mine'),
  },
  sos: {
    raise: (input: { lat?: number; lng?: number; message?: string }) =>
      request<SosAlert>('/sos', { method: 'POST', body: input }),
  },
  jeepneys: {
    publicInfo: (jeepneyId: string) =>
      request<{
        id: string;
        plateNo: string;
        bodyNo: string | null;
        capacity: number;
        route: { code: string; name: string; color: string } | null;
        driverFirstName: string | null;
        driverStatus: string;
      }>(`/jeepneys/${jeepneyId}/public`, { auth: false }),
  },
  waiting: {
    create: (input: { routeId: string; stopId: string }) =>
      request<{ id: string; routeId: string; stopId: string; expiresAt: string; createdAt: string }>(
        '/waiting',
        { method: 'POST', body: input },
      ),
    cancel: (id: string) => request<void>(`/waiting/${id}`, { method: 'DELETE' }),
    counts: (routeId?: string) =>
      request<Array<{ stopId: string; stopName: string; count: number }>>(
        `/waiting/counts${routeId ? `?routeId=${routeId}` : ''}`,
      ),
  },
  announcements: {
    list: () => request<Announcement[]>('/announcements'),
    markRead: (id: string) => request<void>(`/announcements/${id}/read`, { method: 'POST' }),
  },
  share: {
    create: (input: { jeepneyId?: string; routeId?: string; expiresInMinutes?: number }) =>
      request<{ id: string; token: string; expiresAt: string }>('/share', { method: 'POST', body: input }),
    list: () =>
      request<
        Array<{ id: string; token: string; jeepneyId: string | null; routeId: string | null; expiresAt: string; revokedAt: string | null; createdAt: string }>
      >('/share'),
    revoke: (id: string) => request<void>(`/share/${id}`, { method: 'DELETE' }),
    view: (token: string) =>
      request<{
        link: { id: string; token: string; expiresAt: string };
        data: { location: { lat: number; lng: number; recordedAt: string } | null; jeepney: { plateNo: string } | null; route: { name: string } | null } | null;
      }>(`/share/${token}`, { auth: false }),
  },
  ratings: {
    create: (input: { driverId: string; tripId?: string; rating: 'up' | 'down'; comment?: string }) =>
      request<{ id: string }>('/ratings', { method: 'POST', body: input }),
    driverSummary: (driverId: string) =>
      request<{ up: number; down: number; total: number; score: number | null }>(`/ratings/drivers/${driverId}`),
  },
  crowd: {
    report: (input: { jeepneyId: string; level: 'low' | 'medium' | 'high' }) =>
      request<{ id: string }>('/crowd', { method: 'POST', body: input }),
    level: (jeepneyId: string) => request<{ level: string | null }>(`/crowd/${jeepneyId}`),
  },
  fare: {
    rules: () =>
      request<
        Array<{
          id: string;
          routeId: string;
          baseFare: string;
          perStopFare: string;
          studentDiscountPct: number;
          pwdDiscountPct: number;
          seniorDiscountPct: number;
          isActive: boolean;
        }>
      >('/fare'),
    calculate: (input: {
      routeId: string;
      fromStopId: string;
      toStopId: string;
      passengerType: 'regular' | 'student' | 'pwd' | 'senior';
    }) =>
      request<{
        baseFare: number;
        stopsCount: number;
        perStopFare: number;
        subtotal: number;
        discountPct: number;
        discount: number;
        total: number;
        passengerType: string;
      }>('/fare/calculate', { method: 'POST', body: input }),
  },
  reminders: {
    get: () => request<{ enabled: boolean; timeLocal: string; daysOfWeek: number[] }>('/reminders/me'),
    update: (input: { enabled: boolean; timeLocal: string; daysOfWeek: number[] }) =>
      request<{ enabled: boolean; timeLocal: string; daysOfWeek: number[] }>('/reminders/me', {
        method: 'PUT',
        body: input,
      }),
  },
  lostFound: {
    create: (input: { description: string; routeId?: string; jeepneyId?: string }) =>
      request<LostFoundItem>('/lost-found', { method: 'POST', body: input }),
    mine: () => request<LostFoundItem[]>('/lost-found/mine'),
  },
} satisfies Record<string, unknown>;

export type Api = typeof api;
export type { Paginated };


