import { api } from '@/lib/api';
import type {
  EmployeeReportResponse,
  ExpenseReportResponse,
  JobReportResponse,
  StockReportResponse,
} from '@/types';

export type JobReportQuery = {
  from?: string;
  to?: string;
  status?: string;
  customerId?: number;
};

export type EmployeeReportQuery = {
  from?: string;
  to?: string;
  employeeId?: number;
  status?: string;
};

export type ExpenseReportQuery = {
  from?: string;
  to?: string;
  status?: string;
  employeeId?: number;
  category?: string;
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

export async function fetchEmployeeReport(query: EmployeeReportQuery = {}) {
  const { data } = await api.get<EmployeeReportResponse>('/reports/employees', {
    params: query,
  });
  return data;
}

export async function fetchExpenseReport(query: ExpenseReportQuery = {}) {
  const { data } = await api.get<ExpenseReportResponse>('/reports/expenses', {
    params: query,
  });
  return data;
}

export async function fetchStockReport(query: StockReportQuery = {}) {
  const { data } = await api.get<StockReportResponse>('/reports/stock', {
    params: query,
  });
  return data;
}
