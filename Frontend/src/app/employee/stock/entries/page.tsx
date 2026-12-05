'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Button } from 'react-bootstrap';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { DataTable } from '@/components/ui/DataTable';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import {
  deleteStockMovement,
  fetchStockItems,
  fetchStockMovements,
} from '@/lib/api/stock';
import type { StockItem, StockMovement } from '@/types';
import { StockMovementType } from '@/types';
import { getApiErrorMessage } from '@/lib/errors';
import { format } from 'date-fns';

export default function EmployeeStockEntriesPage() {
  const [rows, setRows] = useState<StockMovement[]>([]);
  const [items, setItems] = useState<StockItem[]>([]);
  const [wastageRows, setWastageRows] = useState<StockMovement[]>([]);
  const [usedRows, setUsedRows] = useState<StockMovement[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState<StockMovement | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);

  const remainingByItemId = useMemo(() => {
    const map = new Map<number, { onHand: number; unit: string }>();
    for (const item of items) {
      map.set(item.id, {
        onHand: Number(item.onHand ?? 0),
        unit: item.unit,
      });
    }
    return map;
  }, [items]);

  const wastageByItemId = useMemo(() => {
    const map = new Map<number, number>();
    for (const row of wastageRows) {
      map.set(
        row.stockItemId,
        (map.get(row.stockItemId) ?? 0) + Number(row.quantity),
      );
    }
    return map;
  }, [wastageRows]);

  const usedByItemId = useMemo(() => {
    const map = new Map<number, number>();
    for (const row of usedRows) {
      map.set(
        row.stockItemId,
        (map.get(row.stockItemId) ?? 0) + Number(row.quantity),
      );
    }
    return map;
  }, [usedRows]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [movements, stockItems, wastage, used] = await Promise.all([
        fetchStockMovements({ type: StockMovementType.IN }),
        fetchStockItems(),
        fetchStockMovements({ type: StockMovementType.WASTAGE }),
        fetchStockMovements({ type: StockMovementType.JOB_USE }),
      ]);
      setRows(movements);
      setItems(stockItems);
      setWastageRows(wastage);
      setUsedRows(used);
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const confirmDelete = async () => {
    if (!deleting) return;
    setDeletingBusy(true);
    try {
      await deleteStockMovement(deleting.id);
      toast.success('Stock entry deleted');
      setDeleting(null);
      await load();
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    } finally {
      setDeletingBusy(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Stock Entry"
        subtitle="Incoming stock additions"
        actions={
          <Link href="/employee/stock/entries/new" className="btn btn-primary">
            <i className="bi bi-plus-lg me-1" />
            Add entry
          </Link>
        }
      />

      {loading ? (
        <LoadingSpinner />
      ) : (
        <DataTable
          rows={rows}
          rowKey={(r) => r.id}
          emptyTitle="No stock entries found"
          columns={[
            {
              key: 'date',
              header: 'Date',
              render: (r) =>
                r.movedAt
                  ? format(new Date(r.movedAt), 'dd MMM yyyy')
                  : '—',
            },
            {
              key: 'item',
              header: 'Item',
              render: (r) => r.stockItem?.name ?? r.stockItemId,
            },
            {
              key: 'qty',
              header: 'Quantity',
              render: (r) =>
                `${Number(r.quantity)} ${r.stockItem?.unit ?? ''}`.trim(),
            },
            {
              key: 'used',
              header: 'Used',
              render: (r) => {
                const qty = usedByItemId.get(r.stockItemId) ?? 0;
                const unit = r.stockItem?.unit ?? '';
                return `${qty} ${unit}`.trim();
              },
            },
            {
              key: 'wastage',
              header: 'Wastage',
              render: (r) => {
                const qty = wastageByItemId.get(r.stockItemId) ?? 0;
                const unit = r.stockItem?.unit ?? '';
                return `${qty} ${unit}`.trim();
              },
            },
            {
              key: 'remaining',
              header: 'Remaining',
              render: (r) => {
                const bal = remainingByItemId.get(r.stockItemId);
                if (!bal) return '—';
                return `${bal.onHand} ${bal.unit}`.trim();
              },
            },
            {
              key: 'remarks',
              header: 'Remarks',
              render: (r) => r.remarks || '—',
            },
            {
              key: 'actions',
              header: '',
              render: (r) => (
                <Button
                  size="sm"
                  variant="outline-danger"
                  onClick={() => setDeleting(r)}
                >
                  Delete
                </Button>
              ),
            },
          ]}
        />
      )}

      <ConfirmModal
        show={!!deleting}
        title="Delete stock entry"
        message="Delete this stock entry? On-hand quantity will decrease."
        confirmLabel="Delete"
        loading={deletingBusy}
        onConfirm={confirmDelete}
        onHide={() => setDeleting(null)}
      />
    </>
  );
}
