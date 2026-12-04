import { api } from '@/lib/api';
import type { JobWorkTask, JobWorkTaskStatus } from '@/types';

export async function fetchMyWork(status?: JobWorkTaskStatus) {
  const { data } = await api.get<JobWorkTask[]>('/employee/my-work', {
    params: status ? { status } : undefined,
  });
  return data;
}

export async function fetchMyWorkItem(id: number) {
  const { data } = await api.get<JobWorkTask>(`/employee/my-work/${id}`);
  return data;
}

export async function updateMyWorkStatus(
  id: number,
  status: JobWorkTaskStatus,
  remarks?: string,
) {
  const { data } = await api.patch<JobWorkTask>(`/employee/my-work/${id}/status`, {
    status,
    remarks,
  });
  return data;
}