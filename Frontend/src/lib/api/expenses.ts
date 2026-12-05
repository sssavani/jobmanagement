import { api } from '@/lib/api';
import type { Expense, PaginatedResult } from '@/types';

export type ExpenseQuery = {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  category?: string;
  employeeId?: number;
  jobId?: number;
};

export async function fetchExpenses(query: ExpenseQuery = {}) {
  const { data } = await api.get<PaginatedResult<Expense>>('/expenses', {
    params: query,
  });
  return data;
}

export async function fetchExpense(id: number) {
  const { data } = await api.get<Expense>(`/expenses/${id}`);
  return data;
}

export async function createExpense(payload: Record<string, unknown>) {
  const { data } = await api.post<Expense>('/expenses', payload);
  return data;
}

export async function updateExpense(id: number, payload: Record<string, unknown>) {
  const { data } = await api.patch<Expense>(`/expenses/${id}`, payload);
  return data;
}

export async function deleteExpense(id: number) {
  await api.delete(`/expenses/${id}`);
}

export async function uploadExpenseBill(id: number, file: File) {
  const form = new FormData();
  form.append('file', file);
  const { data } = await api.post<Expense>(`/expenses/${id}/bill`, form, {
    transformRequest: (payload, headers) => {
      if (headers && typeof headers === 'object') {
        delete (headers as Record<string, unknown>)['Content-Type'];
      }
      return payload;
    },
  });
  return data;
}

export async function reviewExpense(
  id: number,
  status: string,
  remarks?: string,
) {
  const { data } = await api.post<Expense>(`/expenses/${id}/review`, {
    status,
    remarks,
  });
  return data;
}

export async function fetchMyExpenses(query: ExpenseQuery = {}) {
  const { data } = await api.get<PaginatedResult<Expense>>('/employee/expenses', {
    params: query,
  });
  return data;
}

export async function createMyExpense(payload: Record<string, unknown>) {
  const { data } = await api.post<Expense>('/employee/expenses', payload);
  return data;
}

export async function deleteMyExpense(id: number) {
  await api.delete(`/employee/expenses/${id}`);
}

export async function updateMyExpense(
  id: number,
  payload: Record<string, unknown>,
) {
  const { data } = await api.patch<Expense>(`/employee/expenses/${id}`, payload);
  return data;
}

export async function fetchMyExpense(id: number) {
  const { data } = await api.get<Expense>(`/employee/expenses/${id}`);
  return data;
}

export async function updateMyExpenseStatus(
  id: number,
  status: string,
  remarks?: string,
) {
  const { data } = await api.patch<Expense>(`/employee/expenses/${id}/status`, {
    status,
    remarks,
  });
  return data;
}

export async function uploadMyExpenseBill(id: number, file: File) {
  const form = new FormData();
  form.append('file', file);
  const { data } = await api.post<Expense>(`/employee/expenses/${id}/bill`, form, {
    transformRequest: (payload, headers) => {
      if (headers && typeof headers === 'object') {
        delete (headers as Record<string, unknown>)['Content-Type'];
      }
      return payload;
    },
  });
  return data;
}
