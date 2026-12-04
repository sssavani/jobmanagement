import { api } from '@/lib/api';
import type { Job, PaginatedResult } from '@/types';

export type JobQuery = {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  priority?: string;
  customerId?: number;
  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC' | 'asc' | 'desc';
};

export async function fetchJobs(query: JobQuery = {}) {
  const { data } = await api.get<PaginatedResult<Job>>('/jobs', { params: query });
  return data;
}

export async function fetchJob(id: number) {
  const { data } = await api.get<Job>(`/jobs/${id}`);
  return data;
}

export async function createJob(payload: Record<string, unknown>) {
  const { data } = await api.post<Job>('/jobs', payload);
  return data;
}

export async function updateJob(id: number, payload: Record<string, unknown>) {
  const { data } = await api.patch<Job>(`/jobs/${id}`, payload);
  return data;
}

export async function deleteJob(id: number) {
  await api.delete(`/jobs/${id}`);
}