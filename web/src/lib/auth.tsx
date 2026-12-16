import { useQueryClient } from '@tanstack/react-query';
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
  refreshSession,
  setAccessToken,
  setSessionExpiredHandler,
} from './api';
import type { AuthResponse, User } from './types';

type AuthState = {
  status: 'loading' | 'authenticated' | 'anonymous';
  user: User | null;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<AuthState['status']>('loading');

  const signOutLocally = useCallback(() => {
    setAccessToken(null);
    // Drop cached lists so the next person on this device can't see them.
    queryClient.clear();
    setUser(null);
    setStatus('anonymous');
  }, [queryClient]);

  const startSession = useCallback((session: AuthResponse) => {
    setAccessToken(session.accessToken);
    setUser(session.user);
    setStatus('authenticated');
  }, []);

  useEffect(() => {
    setSessionExpiredHandler(signOutLocally);
    // On every page load, restore the session from the httpOnly cookie.
    void refreshSession().then((session) => {
      if (session) startSession(session);
      else setStatus('anonymous');
    });
  }, [signOutLocally, startSession]);

  const value = useMemo<AuthState>(
    () => ({
      status,
      user,
      login: async (email, password) =>
        startSession(await api.login(email, password)),
      register: async (email, password) =>
        startSession(await api.register(email, password)),
      logout: async () => {
        await api.logout().catch(() => undefined);
        signOutLocally();
      },
    }),
    [status, user, startSession, signOutLocally],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
