import { api } from '@/lib/api';
import type { Customer, PaginatedResult } from '@/types';

export type CustomerQuery = {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
};

export async function fetchCustomers(query: CustomerQuery = {}) {
  const { data } = await api.get<PaginatedResult<Customer>>('/customers', {
    params: query,
  });
  return data;
}

export async function fetchCustomer(id: number) {
  const { data } = await api.get<Customer>(`/customers/${id}`);
  return data;
}

export async function createCustomer(payload: Record<string, unknown>) {
  const { data } = await api.post<Customer>('/customers', payload);
  return data;
}

export async function updateCustomer(id: number, payload: Record<string, unknown>) {
  const { data } = await api.patch<Customer>(`/customers/${id}`, payload);
  return data;
}

export async function deleteCustomer(id: number) {
  await api.delete(`/customers/${id}`);
}