'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Button } from 'react-bootstrap';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { DataTable } from '@/components/ui/DataTable';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import {
  deleteExpenseCategory,
  fetchExpenseCategories,
} from '@/lib/api/expenseCategories';
import type { ExpenseCategoryMaster } from '@/types';
import { getApiErrorMessage } from '@/lib/errors';

export default function ExpenseCategoriesPage() {
  const [rows, setRows] = useState<ExpenseCategoryMaster[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState<ExpenseCategoryMaster | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setRows(await fetchExpenseCategories());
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
    if (deleting.canDelete === false || (deleting.usageCount ?? 0) > 0) {
      toast.error(
        `Cannot delete "${deleting.name}" because it is used by expenses.`,
      );
      setDeleting(null);
      return;
    }
    setDeletingBusy(true);
    try {
      await deleteExpenseCategory(deleting.id);
      toast.success('Category deleted');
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
        title="Expense Categories"
        subtitle="Travel, Material, Food, Petrol, and custom categories"
        actions={
          <Link
            href="/admin/finance/categories/new"
            className="btn btn-primary"
          >
            <i className="bi bi-plus-lg me-1" />
            Add category
          </Link>
        }
      />

      {loading ? (
        <LoadingSpinner />
      ) : (
        <DataTable
          rows={rows}
          rowKey={(r) => r.id}
          emptyTitle="No expense categories found"
          columns={[
            { key: 'seq', header: '#', render: (r) => r.sequence },
            { key: 'code', header: 'Code', render: (r) => r.code },
            { key: 'name', header: 'Name', render: (r) => r.name },
            {
              key: 'usage',
              header: 'Used in expenses',
              render: (r) => r.usageCount ?? 0,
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
                  r.canDelete === false || (r.usageCount ?? 0) > 0;
                return (
                  <div className="d-flex gap-2">
                    <Link
                      href={`/admin/finance/categories/${r.id}/edit`}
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
                          ? 'Categories in use cannot be deleted'
                          : 'Delete category'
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
        title="Delete category"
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
