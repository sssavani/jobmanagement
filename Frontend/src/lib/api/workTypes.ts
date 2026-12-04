import { api } from '@/lib/api';
import type { JobWorkType } from '@/types';
import type { WorkTypeFormValues } from '@/lib/schemas/workType';

export async function fetchWorkTypes() {
  const { data } = await api.get<JobWorkType[]>('/job-work-types');
  return data;
}

export async function fetchWorkType(id: number) {
  const { data } = await api.get<JobWorkType>(`/job-work-types/${id}`);
  return data;
}

export async function createWorkType(payload: WorkTypeFormValues) {
  const { data } = await api.post<JobWorkType>('/job-work-types', {
    ...payload,
    code: payload.code.trim().toUpperCase().replace(/\s+/g, '_'),
  });
  return data;
}

export async function updateWorkType(id: number, payload: Partial<WorkTypeFormValues>) {
  const body = { ...payload };
  if (body.code) {
    body.code = body.code.trim().toUpperCase().replace(/\s+/g, '_');
  }
  const { data } = await api.patch<JobWorkType>(`/job-work-types/${id}`, body);
  return data;
}

export async function deleteWorkType(id: number) {
  const { data } = await api.delete<{ success: boolean }>(`/job-work-types/${id}`);
  return data;
}
