import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, clearSession, hydrateSession, saveSession, setUnauthorizedHandler } from '../lib/api';
import { getRefreshToken, getAccessToken } from '../lib/api';
import { disconnectSocket } from '../lib/socket';
import type { AuthSession, Driver, SessionMe, Trip, User } from '../types/api';

type AuthStatus = 'loading' | 'signedOut' | 'signedIn';

interface AuthContextValue {
  status: AuthStatus;
  user: User | null;
  driver: Driver | null;
  activeTrip: Trip | null;
  login: (email: string, password: string) => Promise<AuthSession>;
  register: (input: Parameters<typeof api.auth.register>[0]) => Promise<AuthSession>;
  logout: () => Promise<void>;
  refreshMe: () => Promise<SessionMe | null>;
  updateProfile: (input: { displayName?: string; phone?: string | null }) => Promise<void>;
  applyDriverState: (driver: Driver, activeTrip?: Trip | null) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [user, setUser] = useState<User | null>(null);
  const [driver, setDriver] = useState<Driver | null>(null);
  const [activeTrip, setActiveTrip] = useState<Trip | null>(null);

  const signOutLocally = useCallback(() => {
    setUser(null);
    setDriver(null);
    setActiveTrip(null);
    setStatus('signedOut');
    disconnectSocket();
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(signOutLocally);
    return () => setUnauthorizedHandler(null);
  }, [signOutLocally]);

  useEffect(() => {
    let active = true;

    async function bootstrap(): Promise<void> {
      await hydrateSession();
      if (!active) return;
      if (!getAccessToken() && !getRefreshToken()) {
        setStatus('signedOut');
        return;
      }
      try {
        const me = await api.auth.me();
        if (!active) return;
        setUser(me.user);
        setDriver(me.driver);
        setActiveTrip(me.activeTrip ?? null);
        setStatus('signedIn');
      } catch {
        if (!active) return;
        await clearSession();
        signOutLocally();
      }
    }

    void bootstrap();
    return () => {
      active = false;
    };
  }, [signOutLocally]);

  const login = useCallback(async (email: string, password: string) => {
    const session = await api.auth.login(email, password);
    await saveSession(session);
    setUser(session.user);
    setDriver(session.driver);
    setActiveTrip(null);
    setStatus('signedIn');
    return session;
  }, []);

  const register = useCallback(async (input: Parameters<typeof api.auth.register>[0]) => {
    const session = await api.auth.register(input);
    await saveSession(session);
    setUser(session.user);
    setDriver(session.driver);
    setActiveTrip(null);
    setStatus('signedIn');
    return session;
  }, []);

  const logout = useCallback(async () => {
    await api.auth.logout();
    signOutLocally();
  }, [signOutLocally]);

  const refreshMe = useCallback(async () => {
    if (!getAccessToken() && !getRefreshToken()) return null;
    try {
      const me = await api.auth.me();
      setUser(me.user);
      setDriver(me.driver);
      setActiveTrip(me.activeTrip ?? null);
      setStatus('signedIn');
      return me;
    } catch {
      return null;
    }
  }, []);

  const updateProfile = useCallback(
    async (input: { displayName?: string; phone?: string | null }) => {
      const result = await api.auth.updateMe(input);
      setUser(result.user);
      if (result.driver) setDriver(result.driver);
    },
    [],
  );

  const applyDriverState = useCallback((nextDriver: Driver, nextTrip?: Trip | null) => {
    setDriver(nextDriver);
    if (nextTrip !== undefined) setActiveTrip(nextTrip);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      user,
      driver,
      activeTrip,
      login,
      register,
      logout,
      refreshMe,
      updateProfile,
      applyDriverState,
    }),
    [
      status,
      user,
      driver,
      activeTrip,
      login,
      register,
      logout,
      refreshMe,
      updateProfile,
      applyDriverState,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}


