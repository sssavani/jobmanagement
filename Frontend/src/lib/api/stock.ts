import { api } from '@/lib/api';
import type {
  JobStock,
  StockItem,
  StockMovement,
  StockMovementType,
} from '@/types';
import type { StockItemFormValues } from '@/lib/schemas/stockItem';
import type { StockMovementFormValues } from '@/lib/schemas/stockMovement';

export async function fetchStockItems(activeOnly = false) {
  const { data } = await api.get<StockItem[]>('/stock/items', {
    params: activeOnly ? { activeOnly: true } : undefined,
  });
  return data;
}

export async function fetchStockItem(id: number) {
  const { data } = await api.get<StockItem>(`/stock/items/${id}`);
  return data;
}

export async function createStockItem(payload: StockItemFormValues) {
  const { data } = await api.post<StockItem>('/stock/items', {
    ...payload,
    code: payload.code.trim().toUpperCase().replace(/\s+/g, '_'),
  });
  return data;
}

export async function updateStockItem(
  id: number,
  payload: Partial<StockItemFormValues>,
) {
  const body = { ...payload };
  if (body.code) {
    body.code = body.code.trim().toUpperCase().replace(/\s+/g, '_');
  }
  const { data } = await api.patch<StockItem>(`/stock/items/${id}`, body);
  return data;
}

export async function deleteStockItem(id: number) {
  const { data } = await api.delete<{ success: boolean }>(`/stock/items/${id}`);
  return data;
}

export type StockMovementQuery = {
  type?: StockMovementType;
  stockItemId?: number;
  jobId?: number;
};

export async function fetchStockMovements(query: StockMovementQuery = {}) {
  const { data } = await api.get<StockMovement[]>('/stock/movements', {
    params: query,
  });
  return data;
}

export async function createStockMovement(payload: StockMovementFormValues) {
  const { data } = await api.post<StockMovement>('/stock/movements', {
    stockItemId: payload.stockItemId,
    type: payload.type,
    quantity: Number(payload.quantity),
    jobId: payload.jobId || undefined,
    movedAt: payload.movedAt,
    remarks: payload.remarks || undefined,
  });
  return data;
}

export async function deleteStockMovement(id: number) {
  const { data } = await api.delete<{ success: boolean }>(
    `/stock/movements/${id}`,
  );
  return data;
}

export async function fetchJobStock(jobId: number) {
  const { data } = await api.get<JobStock>(`/jobs/${jobId}/stock`);
  return data;
}
