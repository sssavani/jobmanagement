'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Button, Form } from 'react-bootstrap';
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

export default function StockEntriesPage() {
  const [rows, setRows] = useState<StockMovement[]>([]);
  const [items, setItems] = useState<StockItem[]>([]);
  const [wastageRows, setWastageRows] = useState<StockMovement[]>([]);
  const [usedRows, setUsedRows] = useState<StockMovement[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState<StockMovement | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);
  const [itemIdInput, setItemIdInput] = useState(0);
  const [fromInput, setFromInput] = useState('');
  const [toInput, setToInput] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [itemId, setItemId] = useState(0);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [search, setSearch] = useState('');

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
        fetchStockMovements({
          type: StockMovementType.IN,
          stockItemId: itemId || undefined,
        }),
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
  }, [itemId]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      const day = r.movedAt?.slice(0, 10) ?? '';
      if (from && day && day < from) return false;
      if (to && day && day > to) return false;
      if (!q) return true;
      const itemName = r.stockItem?.name ?? '';
      const itemCode = r.stockItem?.code ?? '';
      return (
        itemName.toLowerCase().includes(q) ||
        itemCode.toLowerCase().includes(q) ||
        (r.remarks ?? '').toLowerCase().includes(q)
      );
    });
  }, [rows, from, to, search]);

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
          <Link href="/admin/stock/entries/new" className="btn btn-primary">
            <i className="bi bi-plus-lg me-1" />
            Add entry
          </Link>
        }
      />

      <Form autoComplete="off"
        className="row g-2 mb-3 align-items-end"
        onSubmit={(e) => {
          e.preventDefault();
          setItemId(itemIdInput);
          setFrom(fromInput);
          setTo(toInput);
          setSearch(searchInput.trim());
        }}
      >
        <div className="col-md-3">
          <Form.Label>Item</Form.Label>
          <Form.Select
            value={itemIdInput}
            onChange={(e) => setItemIdInput(Number(e.target.value))}
          >
            <option value={0}>All items</option>
            {items.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name} ({item.code})
              </option>
            ))}
          </Form.Select>
        </div>
        <div className="col-md-2">
          <Form.Label>From</Form.Label>
          <Form.Control
            type="date"
            value={fromInput}
            onChange={(e) => setFromInput(e.target.value)}
          />
        </div>
        <div className="col-md-2">
          <Form.Label>To</Form.Label>
          <Form.Control
            type="date"
            value={toInput}
            onChange={(e) => setToInput(e.target.value)}
          />
        </div>
        <div className="col-md-3">
          <Form.Label>Search</Form.Label>
          <Form.Control
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Item or remarks…"
          />
        </div>
        <div className="col-md-2">
          <Button type="submit" className="w-100">
            <i className="bi bi-search me-1" />
            Search
          </Button>
        </div>
      </Form>

      <div className="text-muted small mb-3">
        {filtered.length} entr{filtered.length === 1 ? 'y' : 'ies'}
        {rows.length !== filtered.length ? ` of ${rows.length}` : ''}
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : (
        <DataTable
          rows={filtered}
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
