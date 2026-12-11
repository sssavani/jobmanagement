import { api } from '@/lib/api';
import type {
  AdminDashboardStats,
  EmployeeDashboardStats,
  TaskManagerDashboardStats,
} from '@/types';

export async function fetchAdminDashboard() {
  const { data } = await api.get<AdminDashboardStats>('/dashboard/admin');
  return data;
}

export async function fetchEmployeeDashboard() {
  const { data } = await api.get<EmployeeDashboardStats>('/dashboard/employee');
  return data;
}

export async function fetchTaskManagerDashboard() {
  const { data } = await api.get<TaskManagerDashboardStats>(
    '/dashboard/task-manager',
  );
  return data;
}