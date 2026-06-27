import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { getMe, loginUser, registerUser } from '@/services/api';
import type { User } from '@/types/api';
import { clearAuthStorage, getStoredUser, getToken, saveToken, saveUser } from '@/utils/storage';

type AuthContextValue = {
  user: User | null;
  loading: boolean;
  authenticated: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (email: string, password: string, name?: string) => Promise<User>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Bootstrap: read token + validate against /auth/me on app start.
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const token = await getToken();
        if (!token) {
          if (active) setUser(null);
          return;
        }
        // Use cached user for instant UI, then validate.
        const cached = await getStoredUser();
        if (active && cached) setUser(cached);

        const fresh = await getMe();
        if (active) {
          setUser(fresh);
          await saveUser(fresh);
        }
      } catch {
        // Token invalid/expired — clear and treat as logged out.
        await clearAuthStorage();
        if (active) setUser(null);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const { token, user: nextUser } = await loginUser({ email, password });
    await saveToken(token);
    await saveUser(nextUser);
    setUser(nextUser);
    return nextUser;
  }, []);

  const register = useCallback(async (email: string, password: string, name?: string) => {
    const { token, user: nextUser } = await registerUser({ email, password, name });
    await saveToken(token);
    await saveUser(nextUser);
    setUser(nextUser);
    return nextUser;
  }, []);

  const logout = useCallback(async () => {
    await clearAuthStorage();
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    const fresh = await getMe();
    setUser(fresh);
    await saveUser(fresh);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      authenticated: !!user,
      login,
      register,
      logout,
      refreshUser,
    }),
    [user, loading, login, register, logout, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
