import { api } from '@/lib/api';
import type { ExpenseCategoryMaster } from '@/types';
import type { ExpenseCategoryFormValues } from '@/lib/schemas/expenseCategory';

export async function fetchExpenseCategories(activeOnly = false) {
  const { data } = await api.get<ExpenseCategoryMaster[]>(
    '/expense-categories',
    { params: activeOnly ? { activeOnly: true } : undefined },
  );
  return data;
}

export async function fetchExpenseCategory(id: number) {
  const { data } = await api.get<ExpenseCategoryMaster>(
    `/expense-categories/${id}`,
  );
  return data;
}

export async function createExpenseCategory(payload: ExpenseCategoryFormValues) {
  const { data } = await api.post<ExpenseCategoryMaster>('/expense-categories', {
    ...payload,
    code: payload.code.trim().toUpperCase().replace(/\s+/g, '_'),
  });
  return data;
}

export async function updateExpenseCategory(
  id: number,
  payload: Partial<ExpenseCategoryFormValues>,
) {
  const body = { ...payload };
  if (body.code) {
    body.code = body.code.trim().toUpperCase().replace(/\s+/g, '_');
  }
  const { data } = await api.patch<ExpenseCategoryMaster>(
    `/expense-categories/${id}`,
    body,
  );
  return data;
}

export async function deleteExpenseCategory(id: number) {
  const { data } = await api.delete<{ success: boolean }>(
    `/expense-categories/${id}`,
  );
  return data;
}
