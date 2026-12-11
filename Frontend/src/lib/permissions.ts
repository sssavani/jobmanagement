import type { AuthUser } from '@/types';
import { UserRole } from '@/types';

export function can(
  user: AuthUser | null | undefined,
  ...keys: string[]
): boolean {
  if (!user) return false;
  if (user.role === UserRole.SUPER_ADMIN) return true;
  const perms = user.permissions ?? [];
  if (perms.includes('*')) return true;
  if (!keys.length) return true;
  return keys.some((k) => perms.includes(k));
}

export function canAny(
  user: AuthUser | null | undefined,
  keys: string[],
): boolean {
  return can(user, ...keys);
}
