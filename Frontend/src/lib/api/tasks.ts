import { api } from '@/lib/api';
import type { JobWorkTask } from '@/types';

export async function fetchJobWorkTasks(jobId: number) {
  const { data } = await api.get<JobWorkTask[]>(`/jobs/${jobId}/work-tasks`);
  return data;
}

export async function addJobWorkTask(jobId: number, jobWorkTypeId: number) {
  const { data } = await api.post<JobWorkTask>(`/jobs/${jobId}/work-tasks`, {
    jobWorkTypeId,
  });
  return data;
}

export async function assignWorkTask(taskId: number, employeeId: number) {
  const { data } = await api.post<JobWorkTask>(
    `/job-work-tasks/${taskId}/assign`,
    { employeeId },
  );
  return data;
}

export async function assignWorkTaskEmployees(
  taskId: number,
  employeeIds: number[],
  remarks?: string,
) {
  const { data } = await api.post<JobWorkTask>(
    `/job-work-tasks/${taskId}/assign-employees`,
    { employeeIds, remarks },
  );
  return data;
}

export async function assignWorkTaskTaskManagers(
  taskId: number,
  taskManagerIds: number[],
  remarks?: string,
  description?: string,
) {
  const { data } = await api.post<JobWorkTask>(
    `/job-work-tasks/${taskId}/assign-task-managers`,
    { taskManagerIds, remarks, description },
  );
  return data;
}

export async function reassignWorkTask(taskId: number, employeeId: number) {
  const { data } = await api.post<JobWorkTask>(
    `/job-work-tasks/${taskId}/reassign`,
    { employeeId },
  );
  return data;
}

export async function updateWorkTask(
  taskId: number,
  payload: Record<string, unknown>,
) {
  const { data } = await api.patch<JobWorkTask>(
    `/job-work-tasks/${taskId}`,
    payload,
  );
  return data;
}