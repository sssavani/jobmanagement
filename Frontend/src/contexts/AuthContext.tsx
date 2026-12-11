'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useRouter } from 'next/navigation';
import type { AuthUser } from '@/types';
import { UserRole } from '@/types';
import {
  clearAuthSession,
  getAccessToken,
  getDashboardPath,
  getStoredUser,
  setAuthSession,
} from '@/lib/auth';
import { loginApi, logoutApi } from '@/lib/api/auth';
import { can as canPermission } from '@/lib/permissions';

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  isAdmin: boolean;
  isEmployee: boolean;
  isTaskManager: boolean;
  isCustomer: boolean;
  isSuperAdmin: boolean;
  can: (...keys: string[]) => boolean;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const token = getAccessToken();
    const stored = getStoredUser();
    if (token && stored) setUser(stored);
    setLoading(false);
  }, []);

  const login = useCallback(
    async (username: string, password: string) => {
      const data = await loginApi(username, password);
      setAuthSession(data.accessToken, data.refreshToken, data.user);
      setUser(data.user);
      router.replace(getDashboardPath(data.user));
    },
    [router],
  );

  const logout = useCallback(async () => {
    try {
      await logoutApi();
    } catch {
      /* ignore */
    }
    clearAuthSession();
    setUser(null);
    router.replace('/login');
  }, [router]);

  const can = useCallback(
    (...keys: string[]) => canPermission(user, ...keys),
    [user],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      login,
      logout,
      isAdmin:
        !!user &&
        (user.userType === 'ADMIN' ||
          user.role === UserRole.ADMIN ||
          user.role === UserRole.SUPER_ADMIN),
      isEmployee:
        !!user &&
        (user.userType === 'EMPLOYEE' || user.role === UserRole.EMPLOYEE),
      isTaskManager:
        !!user &&
        (user.userType === 'TASK_MANAGER' ||
          user.role === UserRole.TASK_MANAGER),
      isCustomer:
        !!user &&
        (user.userType === 'CUSTOMER' || user.role === UserRole.CUSTOMER),
      isSuperAdmin: !!user && user.role === UserRole.SUPER_ADMIN,
      can,
    }),
    [user, loading, login, logout, can],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
