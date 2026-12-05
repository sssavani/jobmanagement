import { api } from '@/lib/api';
import type {
  CashCredit,
  CashReconciliation,
  CashReturn,
  EmployeeBalance,
  PaginatedResult,
} from '@/types';

export type FinanceQuery = {
  page?: number;
  limit?: number;
  search?: string;
  employeeId?: number;
  status?: string;
  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC' | 'asc' | 'desc';
};

export async function fetchBalances() {
  const { data } = await api.get<EmployeeBalance[]>('/finance/balances');
  return data;
}

export async function fetchBalance(employeeId: number) {
  const { data } = await api.get<EmployeeBalance>(
    `/finance/balances/${employeeId}`,
  );
  return data;
}

export async function fetchCredits(query: FinanceQuery = {}) {
  const { data } = await api.get<PaginatedResult<CashCredit>>(
    '/finance/credits',
    { params: query },
  );
  return data;
}

export async function createCredit(payload: Record<string, unknown>) {
  const { data } = await api.post<CashCredit>('/finance/credits', payload);
  return data;
}

export async function deleteCredit(id: number) {
  await api.delete(`/finance/credits/${id}`);
}

export async function fetchReturns(query: FinanceQuery = {}) {
  const { data } = await api.get<PaginatedResult<CashReturn>>(
    '/finance/returns',
    { params: query },
  );
  return data;
}

export async function createReturn(payload: Record<string, unknown>) {
  const { data } = await api.post<CashReturn>('/finance/returns', payload);
  return data;
}

export async function updateReturnStatus(
  id: number,
  status: string,
  remarks?: string,
) {
  const { data } = await api.patch<CashReturn>(`/finance/returns/${id}/status`, {
    status,
    remarks,
  });
  return data;
}

export async function deleteReturn(id: number) {
  await api.delete(`/finance/returns/${id}`);
}

export async function fetchReconciliations(query: FinanceQuery = {}) {
  const { data } = await api.get<PaginatedResult<CashReconciliation>>(
    '/finance/reconciliations',
    { params: query },
  );
  return data;
}

export async function createReconciliation(payload: {
  employeeId: number;
  notes?: string;
}) {
  const { data } = await api.post<CashReconciliation>(
    '/finance/reconciliations',
    payload,
  );
  return data;
}

export async function fetchMyBalance() {
  const { data } = await api.get<EmployeeBalance>('/employee/finance/balance');
  return data;
}

export async function fetchMyCredits(query: FinanceQuery = {}) {
  const { data } = await api.get<PaginatedResult<CashCredit>>(
    '/employee/finance/credits',
    { params: query },
  );
  return data;
}

export async function fetchMyReturns(query: FinanceQuery = {}) {
  const { data } = await api.get<PaginatedResult<CashReturn>>(
    '/employee/finance/returns',
    { params: query },
  );
  return data;
}

export async function createMyReturn(payload: Record<string, unknown>) {
  const { data } = await api.post<CashReturn>(
    '/employee/finance/returns',
    payload,
  );
  return data;
}

export async function deleteMyReturn(id: number) {
  await api.delete(`/employee/finance/returns/${id}`);
}
