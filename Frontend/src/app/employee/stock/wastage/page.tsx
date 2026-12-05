'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Button } from 'react-bootstrap';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { DataTable } from '@/components/ui/DataTable';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { deleteStockMovement, fetchStockMovements } from '@/lib/api/stock';
import type { StockMovement } from '@/types';
import { StockMovementType } from '@/types';
import { getApiErrorMessage } from '@/lib/errors';
import { format } from 'date-fns';

export default function EmployeeStockWastagePage() {
  const [rows, setRows] = useState<StockMovement[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState<StockMovement | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setRows(await fetchStockMovements({ type: StockMovementType.WASTAGE }));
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
          <Link href="/employee/stock/wastage/new" className="btn btn-primary">
            <i className="bi bi-plus-lg me-1" />
            Add wastage
          </Link>
        }
      />

      {loading ? (
        <LoadingSpinner />
      ) : (
        <DataTable
          rows={rows}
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
