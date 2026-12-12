import { api } from '@/lib/api';
import type { JobWorkTask, JobWorkTaskStatus } from '@/types';

export async function fetchTaskManagerMyWork(status?: JobWorkTaskStatus) {
  const { data } = await api.get<JobWorkTask[]>('/task-manager/my-work', {
    params: status ? { status } : undefined,
  });
  return data;
}

/** Every work type on the job (including ones assigned to other task managers). */
export async function fetchTaskManagerJobWork(jobId: number) {
  const { data } = await api.get<JobWorkTask[]>(
    `/task-manager/my-work/jobs/${jobId}`,
  );
  return data;
}

export async function fetchTaskManagerMyWorkItem(id: number) {
  const { data } = await api.get<JobWorkTask>(`/task-manager/my-work/${id}`);
  return data;
}

export async function updateTaskManagerMyWorkStatus(
  id: number,
  status: JobWorkTaskStatus,
  remarks?: string,
) {
  const { data } = await api.patch<JobWorkTask>(
    `/task-manager/my-work/${id}/status`,
    { status, remarks },
  );
  return data;
}

export async function updateTaskManagerMyWorkRemarks(
  id: number,
  remarks: string,
) {
  const { data } = await api.patch<JobWorkTask>(
    `/task-manager/my-work/${id}/remarks`,
    { remarks },
  );
  return data;
}