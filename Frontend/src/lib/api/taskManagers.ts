import { api } from '@/lib/api';
import type { PaginatedResult, TaskManager } from '@/types';

export type TaskManagerQuery = {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
};

export async function fetchTaskManagers(query: TaskManagerQuery = {}) {
  const { data } = await api.get<PaginatedResult<TaskManager>>('/task-managers', {
    params: query,
  });
  return data;
}

export async function fetchTaskManager(id: number) {
  const { data } = await api.get<TaskManager>(`/task-managers/${id}`);
  return data;
}

export async function createTaskManager(payload: Record<string, unknown>) {
  const { data } = await api.post<TaskManager>('/task-managers', payload);
  return data;
}

export async function updateTaskManager(id: number, payload: Record<string, unknown>) {
  const { data } = await api.patch<TaskManager>(`/task-managers/${id}`, payload);
  return data;
}

export async function deleteTaskManager(id: number) {
  await api.delete(`/task-managers/${id}`);
}