import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  api,
  authStore,
  login as loginRequest,
  logout as logoutRequest,
  setUnauthorizedHandler,
} from '../lib/api';
import { closeSocket } from '../lib/socket';
import type { AdminUser } from '../types';

interface AuthContextValue {
  user: AdminUser | null;
  ready: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }): ReactNode {
  const [user, setUser] = useState<AdminUser | null>(() => authStore.user);
  const [ready, setReady] = useState(false);

  const clearSession = useCallback(() => {
    closeSocket();
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(clearSession);
    return () => setUnauthorizedHandler(null);
  }, [clearSession]);

  useEffect(() => {
    let cancelled = false;

    async function verify(): Promise<void> {
      if (!authStore.access && !authStore.refresh) {
        setReady(true);
        return;
      }
      try {
        const result = await api<{ user: AdminUser }>('/auth/me');
        if (cancelled) return;
        if (result.user.role !== 'admin') {
          authStore.clear();
          setUser(null);
        } else {
          setUser(result.user);
        }
      } catch {
        if (!cancelled) {
          authStore.clear();
          setUser(null);
        }
      } finally {
        if (!cancelled) setReady(true);
      }
    }

    void verify();
    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const session = await loginRequest(email, password);
    setUser(session.user);
  }, []);

  const logout = useCallback(async () => {
    await logoutRequest();
    clearSession();
  }, [clearSession]);

  const refresh = useCallback(async () => {
    const result = await api<{ user: AdminUser }>('/auth/me');
    setUser(result.user);
  }, []);

  const value = useMemo(
    () => ({ user, ready, login, logout, refresh }),
    [user, ready, login, logout, refresh],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
