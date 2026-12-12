import { api } from '@/lib/api';
import type { Employee, Overtime, OvertimeListResponse } from '@/types';

export async function fetchOvertimeEmployees() {
  const { data } = await api.get<Employee[]>('/overtime/employees');
  return data;
}

export type OvertimeQuery = {
  employeeId?: number;
  year?: number;
  month?: number;
};

export async function fetchOvertime(query: OvertimeQuery = {}) {
  const { data } = await api.get<OvertimeListResponse>('/overtime', {
    params: query,
  });
  return data;
}

export async function createOvertime(payload: {
  employeeId: number;
  overtimeDate: string;
  hours: number;
  ratePerHour: number;
  notes?: string;
}) {
  const { data } = await api.post<Overtime>('/overtime', payload);
  return data;
}

export async function deleteOvertime(id: number) {
  const { data } = await api.delete<{ success: boolean }>(`/overtime/${id}`);
  return data;
}
