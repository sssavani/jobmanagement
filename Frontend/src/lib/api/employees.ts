import { api } from '@/lib/api';
import type { Employee, PaginatedResult } from '@/types';

export type EmployeeQuery = {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
};

export async function fetchEmployees(query: EmployeeQuery = {}) {
  const { data } = await api.get<PaginatedResult<Employee>>('/employees', {
    params: query,
  });
  return data;
}

export async function fetchEmployee(id: number) {
  const { data } = await api.get<Employee>(`/employees/${id}`);
  return data;
}

export async function createEmployee(payload: Record<string, unknown>) {
  const { data } = await api.post<Employee>('/employees', payload);
  return data;
}

export async function updateEmployee(id: number, payload: Record<string, unknown>) {
  const { data } = await api.patch<Employee>(`/employees/${id}`, payload);
  return data;
}

export async function uploadEmployeePhoto(id: number, file: File) {
  const form = new FormData();
  form.append('file', file);
  const { data } = await api.post<Employee>(`/employees/${id}/photo`, form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
}

export async function deleteEmployee(id: number) {
  const { data } = await api.delete<{ success: boolean }>(`/employees/${id}`);
  return data;
}