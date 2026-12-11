import { api } from '@/lib/api';
import type { JobType } from '@/types';

export type JobTypePayload = {
  name: string;
  options?: { label: string }[];
};

export async function fetchJobTypes() {
  const { data } = await api.get<JobType[]>('/job-types');
  return data;
}

export async function fetchJobType(id: number) {
  const { data } = await api.get<JobType>(`/job-types/${id}`);
  return data;
}

export async function createJobType(payload: JobTypePayload) {
  const { data } = await api.post<JobType>('/job-types', payload);
  return data;
}

export async function updateJobType(id: number, payload: Partial<JobTypePayload>) {
  const { data } = await api.patch<JobType>(`/job-types/${id}`, payload);
  return data;
}

export async function deleteJobType(id: number) {
  const { data } = await api.delete<{ success: boolean }>(`/job-types/${id}`);
  return data;
}
