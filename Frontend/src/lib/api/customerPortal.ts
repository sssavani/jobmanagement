import { api } from '@/lib/api';
import type { CustomerDashboardStats, Job, PaginatedResult } from '@/types';

export type CustomerJobQuery = {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
};

export async function fetchCustomerDashboard() {
  const { data } = await api.get<CustomerDashboardStats>('/customer/dashboard');
  return data;
}

export async function fetchCustomerJobs(query: CustomerJobQuery = {}) {
  const { data } = await api.get<PaginatedResult<Job>>('/customer/jobs', {
    params: query,
  });
  return data;
}

export async function fetchCustomerJob(id: number) {
  const { data } = await api.get<Job>(`/customer/jobs/${id}`);
  return data;
}
