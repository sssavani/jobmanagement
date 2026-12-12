import { api } from '@/lib/api';
import type {
  JobReportResponse,
  StockReportResponse,
  TaskManagerReportResponse,
} from '@/types';

export type JobReportQuery = {
  from?: string;
  to?: string;
  status?: string;
  customerId?: number;
};

export type TaskManagerReportQuery = {
  from?: string;
  to?: string;
  taskManagerId?: number;
  status?: string;
};

export type StockReportQuery = {
  stockItemId?: number;
};

export async function fetchJobReport(query: JobReportQuery = {}) {
  const { data } = await api.get<JobReportResponse>('/reports/jobs', {
    params: query,
  });
  return data;
}

export async function fetchTaskManagerReport(
  query: TaskManagerReportQuery = {},
) {
  const { data } = await api.get<TaskManagerReportResponse>(
    '/reports/task-managers',
    { params: query },
  );
  return data;
}

export async function fetchStockReport(query: StockReportQuery = {}) {
  const { data } = await api.get<StockReportResponse>('/reports/stock', {
    params: query,
  });
  return data;
}
