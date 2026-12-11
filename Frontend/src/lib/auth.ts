import Cookies from 'js-cookie';
import type { AuthUser } from '@/types';

const ACCESS_KEY = 'jms_access_token';
const REFRESH_KEY = 'jms_refresh_token';
const USER_KEY = 'jms_user';

export function getAccessToken(): string | undefined {
  return Cookies.get(ACCESS_KEY);
}

export function getRefreshToken(): string | undefined {
  return Cookies.get(REFRESH_KEY);
}

export function getStoredUser(): AuthUser | null {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

export function setAuthSession(
  accessToken: string,
  refreshToken: string,
  user: AuthUser,
): void {
  Cookies.set(ACCESS_KEY, accessToken, { expires: 7, sameSite: 'lax' });
  Cookies.set(REFRESH_KEY, refreshToken, { expires: 14, sameSite: 'lax' });
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearAuthSession(): void {
  Cookies.remove(ACCESS_KEY);
  Cookies.remove(REFRESH_KEY);
  localStorage.removeItem(USER_KEY);
}

export function getDashboardPath(user: AuthUser): string {
  if (user.userType === 'CUSTOMER' || user.role === 'CUSTOMER') {
    return '/customer/dashboard';
  }
  if (user.userType === 'EMPLOYEE' || user.role === 'EMPLOYEE') {
    return '/employee/dashboard';
  }
  if (user.userType === 'TASK_MANAGER' || user.role === 'TASK_MANAGER') {
    return '/task-manager/dashboard';
  }
  return '/admin/dashboard';
}