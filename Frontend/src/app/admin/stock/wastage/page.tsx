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

type SourceFilter = 'all' | 'job' | 'manual';

export default function StockWastagePage() {
  const [rows, setRows] = useState<StockMovement[]>([]);
  const [items, setItems] = useState<StockItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState<StockMovement | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);
  const [itemIdInput, setItemIdInput] = useState(0);
  const [fromInput, setFromInput] = useState('');
  const [toInput, setToInput] = useState('');
  const [sourceInput, setSourceInput] = useState<SourceFilter>('all');
  const [searchInput, setSearchInput] = useState('');
  const [itemId, setItemId] = useState(0);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [source, setSource] = useState<SourceFilter>('all');
  const [search, setSearch] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [movements, stockItems] = await Promise.all([
        fetchStockMovements({
          type: StockMovementType.WASTAGE,
          stockItemId: itemId || undefined,
        }),
        fetchStockItems(),
      ]);
      setRows(movements);
      setItems(stockItems);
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
      if (source === 'job' && !r.jobId) return false;
      if (source === 'manual' && r.jobId) return false;
      if (!q) return true;
      const itemName = r.stockItem?.name ?? '';
      const jobLabel = r.job
        ? `${r.job.jobNumber} ${r.job.title}`
        : 'manual';
      return (
        itemName.toLowerCase().includes(q) ||
        jobLabel.toLowerCase().includes(q) ||
        (r.remarks ?? '').toLowerCase().includes(q)
      );
    });
  }, [rows, from, to, source, search]);

  const confirmDelete = async () => {
    if (!deleting) return;
    setDeletingBusy(true);
    try {
      await deleteStockMovement(deleting.id);
      toast.success('Wastage entry deleted');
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
        title="Wastage"
        subtitle="Stock written off as wastage (job-linked or manual)"
        actions={
          <Link href="/admin/stock/wastage/new" className="btn btn-primary">
            <i className="bi bi-plus-lg me-1" />
            Add wastage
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
          setSource(sourceInput);
          setSearch(searchInput.trim());
        }}
      >
        <div className="col-md-2">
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
        <div className="col-md-2">
          <Form.Label>Source</Form.Label>
          <Form.Select
            value={sourceInput}
            onChange={(e) => setSourceInput(e.target.value as SourceFilter)}
          >
            <option value="all">All sources</option>
            <option value="job">Job linked</option>
            <option value="manual">Manual</option>
          </Form.Select>
        </div>
        <div className="col-md-2">
          <Form.Label>Search</Form.Label>
          <Form.Control
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Item, job, remarks…"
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
          emptyTitle="No wastage entries found"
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
              key: 'job',
              header: 'Job',
              render: (r) =>
                r.job ? `${r.job.jobNumber} — ${r.job.title}` : 'Manual',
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
        title="Delete wastage"
        message="Delete this wastage entry? On-hand quantity will increase."
        confirmLabel="Delete"
        loading={deletingBusy}
        onConfirm={confirmDelete}
        onHide={() => setDeleting(null)}
      />
    </>
  );
}
