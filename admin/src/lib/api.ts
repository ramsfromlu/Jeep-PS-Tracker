import type { AdminOverview, AdminOverviewPeriod, AuthResponse } from '../types';

const API_BASE = (import.meta.env.VITE_API_URL as string | undefined) ?? '/api/v1';
export const API_BASE_URL = API_BASE;
const ACCESS_KEY = 'jeep.admin.access';
const REFRESH_KEY = 'jeep.admin.refresh';
const USER_KEY = 'jeep.admin.user';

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

export const authStore = {
  get access(): string | null {
    return localStorage.getItem(ACCESS_KEY);
  },
  get refresh(): string | null {
    return localStorage.getItem(REFRESH_KEY);
  },
  get user(): AuthResponse['user'] | null {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as AuthResponse['user'];
    } catch {
      return null;
    }
  },
  save(session: AuthResponse): void {
    localStorage.setItem(ACCESS_KEY, session.accessToken);
    localStorage.setItem(REFRESH_KEY, session.refreshToken);
    localStorage.setItem(USER_KEY, JSON.stringify(session.user));
  },
  updateTokens(accessToken: string, refreshToken: string): void {
    localStorage.setItem(ACCESS_KEY, accessToken);
    localStorage.setItem(REFRESH_KEY, refreshToken);
  },
  clear(): void {
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);
    localStorage.removeItem(USER_KEY);
  },
};

type UnauthorizedHandler = () => void;
let onUnauthorized: UnauthorizedHandler | null = null;

export function setUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  onUnauthorized = handler;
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

async function rawRequest<T>(path: string, options: RequestOptions): Promise<T> {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  const token = authStore.access;
  if (options.auth !== false && token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`${API_BASE}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });

  if (response.status === 204) return undefined as T;
  if (!response.ok) throw await parseError(response);

  const payload = (await response.json()) as { data: T };
  return payload.data;
}

let refreshInFlight: Promise<boolean> | null = null;

async function refreshSession(): Promise<boolean> {
  if (refreshInFlight) return refreshInFlight;

  const token = authStore.refresh;
  if (!token) return false;

  refreshInFlight = (async () => {
    try {
      const session = await rawRequest<AuthResponse>('/auth/refresh', {
        method: 'POST',
        body: { refreshToken: token },
        auth: false,
      });
      authStore.save(session);
      return true;
    } catch {
      authStore.clear();
      onUnauthorized?.();
      return false;
    } finally {
      refreshInFlight = null;
    }
  })();

  return refreshInFlight;
}

export async function api<T>(path: string, options: RequestOptions = {}): Promise<T> {
  try {
    return await rawRequest<T>(path, options);
  } catch (error) {
    if (error instanceof ApiError && error.status === 401 && options.auth !== false) {
      const refreshed = await refreshSession();
      if (refreshed) return rawRequest<T>(path, options);
    }
    throw error;
  }
}

export async function login(email: string, password: string): Promise<AuthResponse> {
  const session = await rawRequest<AuthResponse>('/auth/login', {
    method: 'POST',
    body: { email, password },
    auth: false,
  });
  if (session.user.role !== 'admin') {
    throw new ApiError(403, 'ADMIN_ONLY', 'This dashboard is only available to admin accounts.');
  }
  authStore.save(session);
  return session;
}

/** Read-only aggregates for the reference-style dashboard cards. */
export async function getAdminOverview(period: AdminOverviewPeriod): Promise<AdminOverview> {
  return api<AdminOverview>(`/admin/analytics/overview?period=${period}`);
}

export async function logout(): Promise<void> {
  const refreshToken = authStore.refresh;
  authStore.clear();
  if (!refreshToken) return;
  try {
    await api<void>('/auth/logout', { method: 'POST', body: { refreshToken } });
  } catch {
    // The local session is already gone; a failed revoke is harmless.
  }
}
