import { api } from '@/lib/api';
import type { JobWorkType } from '@/types';

export async function fetchWorkTypes() {
  const { data } = await api.get<JobWorkType[]>('/job-work-types');
  return data;
}

export async function fetchWorkType(id: number) {
  const { data } = await api.get<JobWorkType>(`/job-work-types/${id}`);
  return data;
}

export async function createWorkType(payload: {
  name: string;
  attachmentEnabled?: boolean;
}) {
  const { data } = await api.post<JobWorkType>('/job-work-types', payload);
  return data;
}

export async function updateWorkType(
  id: number,
  payload: { name?: string; attachmentEnabled?: boolean },
) {
  const { data } = await api.patch<JobWorkType>(`/job-work-types/${id}`, payload);
  return data;
}

export async function deleteWorkType(id: number) {
  const { data } = await api.delete<{ success: boolean }>(`/job-work-types/${id}`);
  return data;
}
