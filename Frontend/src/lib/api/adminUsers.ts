import { api } from '@/lib/api';
import type { AdminUser, PaginatedResult } from '@/types';

export type AdminUserQuery = {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  roleId?: number;
};

export async function fetchAdminUsers(query: AdminUserQuery = {}) {
  const { data } = await api.get<PaginatedResult<AdminUser>>('/admin-users', {
    params: query,
  });
  return data;
}

export async function fetchAdminUser(id: number) {
  const { data } = await api.get<AdminUser>(`/admin-users/${id}`);
  return data;
}

export async function createAdminUser(payload: Record<string, unknown>) {
  const { data } = await api.post<AdminUser>('/admin-users', payload);
  return data;
}

export async function updateAdminUser(id: number, payload: Record<string, unknown>) {
  const { data } = await api.patch<AdminUser>(`/admin-users/${id}`, payload);
  return data;
}

export async function deleteAdminUser(id: number) {
  await api.delete(`/admin-users/${id}`);
}

export async function resetAdminPassword(id: number, password: string) {
  await api.patch(`/admin-users/${id}/reset-password`, { password });
}