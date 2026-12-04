import { api } from '@/lib/api';
import type { AdminDashboardStats, EmployeeDashboardStats } from '@/types';

export async function fetchAdminDashboard() {
  const { data } = await api.get<AdminDashboardStats>('/dashboard/admin');
  return data;
}

export async function fetchEmployeeDashboard() {
  const { data } = await api.get<EmployeeDashboardStats>('/dashboard/employee');
  return data;
}