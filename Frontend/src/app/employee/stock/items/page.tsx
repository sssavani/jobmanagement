'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Button } from 'react-bootstrap';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { DataTable } from '@/components/ui/DataTable';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { deleteStockItem, fetchStockItems } from '@/lib/api/stock';
import type { StockItem } from '@/types';
import { getApiErrorMessage } from '@/lib/errors';

export default function EmployeeStockItemsPage() {
  const [rows, setRows] = useState<StockItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState<StockItem | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setRows(await fetchStockItems());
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
    if (deleting.canDelete === false || (deleting.movementCount ?? 0) > 0) {
      toast.error(
        `Cannot delete "${deleting.name}" because it has stock movements.`,
      );
      setDeleting(null);
      return;
    }
    setDeletingBusy(true);
    try {
      await deleteStockItem(deleting.id);
      toast.success('Stock item deleted');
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
        title="Stock Items"
        subtitle="Catalog of materials and consumables"
        actions={
          <Link href="/employee/stock/items/new" className="btn btn-primary">
            <i className="bi bi-plus-lg me-1" />
            Add item
          </Link>
        }
      />

      {loading ? (
        <LoadingSpinner />
      ) : (
        <DataTable
          rows={rows}
          rowKey={(r) => r.id}
          emptyTitle="No stock items found"
          columns={[
            { key: 'code', header: 'Code', render: (r) => r.code },
            { key: 'name', header: 'Name', render: (r) => r.name },
            { key: 'unit', header: 'Unit', render: (r) => r.unit },
            {
              key: 'onHand',
              header: 'On hand',
              render: (r) => Number(r.onHand ?? 0),
            },
            {
              key: 'active',
              header: 'Active',
              render: (r) => (
                <span
                  className={`badge ${r.isActive ? 'text-bg-success' : 'text-bg-secondary'}`}
                >
                  {r.isActive ? 'Yes' : 'No'}
                </span>
              ),
            },
            {
              key: 'actions',
              header: 'Actions',
              render: (r) => {
                const locked =
                  r.canDelete === false || (r.movementCount ?? 0) > 0;
                return (
                  <div className="d-flex gap-2">
                    <Link
                      href={`/employee/stock/items/${r.id}/edit`}
                      className="btn btn-sm btn-outline-primary"
                    >
                      Edit
                    </Link>
                    <Button
                      size="sm"
                      variant="outline-danger"
                      disabled={locked}
                      title={
                        locked
                          ? 'Items with movements cannot be deleted'
                          : 'Delete item'
                      }
                      onClick={() => setDeleting(r)}
                    >
                      Delete
                    </Button>
                  </div>
                );
              },
            },
          ]}
        />
      )}

      <ConfirmModal
        show={!!deleting}
        title="Delete stock item"
        message={
          deleting
            ? `Delete "${deleting.name}"? This cannot be undone.`
            : ''
        }
        confirmLabel="Delete"
        loading={deletingBusy}
        onConfirm={confirmDelete}
        onHide={() => setDeleting(null)}
      />
    </>
  );
}
