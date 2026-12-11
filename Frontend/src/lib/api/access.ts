import { api } from '@/lib/api';
import type {
  Department,
  PaginatedResult,
  PermissionModule,
  UserStatus,
} from '@/types';

export async function fetchAccessCatalog() {
  const { data } = await api.get<PermissionModule[]>('/access/catalog');
  return data;
}

export async function fetchDepartmentOptions() {
  const { data } = await api.get<Department[]>('/departments/options');
  return data;
}

export type DepartmentQuery = {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
};

export async function fetchDepartments(query: DepartmentQuery = {}) {
  const { data } = await api.get<PaginatedResult<Department>>('/departments', {
    params: query,
  });
  return data;
}

export async function fetchDepartment(id: number) {
  const { data } = await api.get<Department>(`/departments/${id}`);
  return data;
}

export async function createDepartment(payload: {
  name: string;
  description?: string;
  status?: UserStatus;
}) {
  const { data } = await api.post<Department>('/departments', payload);
  return data;
}

export async function updateDepartment(
  id: number,
  payload: {
    name?: string;
    description?: string;
    status?: UserStatus;
  },
) {
  const { data } = await api.patch<Department>(`/departments/${id}`, payload);
  return data;
}

export async function deleteDepartment(id: number) {
  const { data } = await api.delete<{ success: boolean }>(
    `/departments/${id}`,
  );
  return data;
}

export async function fetchDepartmentPrivileges(id: number) {
  const { data } = await api.get<string[]>(`/departments/${id}/privileges`);
  return data;
}

export async function setDepartmentPrivileges(
  id: number,
  permissionKeys: string[],
) {
  const { data } = await api.put<string[]>(`/departments/${id}/privileges`, {
    permissionKeys,
  });
  return data;
}
