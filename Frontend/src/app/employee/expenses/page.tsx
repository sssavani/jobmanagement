'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button, Form, Pagination } from 'react-bootstrap';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { DataTable } from '@/components/ui/DataTable';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { deleteMyExpense, fetchMyExpenses } from '@/lib/api/expenses';
import { fetchMyBalance } from '@/lib/api/finance';
import { formatCategory, formatMoney } from '@/lib/format';
import type { Expense } from '@/types';
import { ExpenseStatus } from '@/types';
import { getApiErrorMessage } from '@/lib/errors';

export default function EmployeeExpensesPage() {
  const router = useRouter();
  const [rows, setRows] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusInput, setStatusInput] = useState<ExpenseStatus | ''>('');
  const [status, setStatus] = useState<ExpenseStatus | ''>('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [availableBalance, setAvailableBalance] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [res, balance] = await Promise.all([
        fetchMyExpenses({
          page,
          limit: 10,
          status: status || undefined,
        }),
        fetchMyBalance(),
      ]);
      setRows(res.data);
      setTotalPages(res.meta.totalPages);
      setAvailableBalance(balance.availableBalance);
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [page, status]);

  useEffect(() => {
    load();
  }, [load]);

  const remove = async (id: number) => {
    if (!confirm('Delete this expense?')) return;
    try {
      await deleteMyExpense(id);
      toast.success('Expense deleted');
      load();
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    }
  };

  return (
    <>
      <PageHeader
        title="My Expenses"
        subtitle="Enter expenses against your available cash"
        actions={
          <Link href="/employee/expenses/new" className="btn btn-primary">
            <i className="bi bi-plus-lg me-1" />
            Add expense
          </Link>
        }
      />
      {availableBalance != null ? (
        <p className="text-muted mb-3">
          Available balance:{' '}
          <strong>{formatMoney(availableBalance)}</strong>
        </p>
      ) : null}
      <Form autoComplete="off"
        className="row g-2 mb-3 align-items-end"
        onSubmit={(e) => {
          e.preventDefault();
          setStatus(statusInput);
          setPage(1);
        }}
      >
        <div className="col-md-3">
          <Form.Label>Status</Form.Label>
          <Form.Select
            value={statusInput}
            onChange={(e) =>
              setStatusInput(e.target.value as ExpenseStatus | '')
            }
          >
            <option value="">All statuses</option>
            {Object.values(ExpenseStatus).map((s) => (
              <option key={s} value={s}>
                {s.replace(/_/g, ' ')}
              </option>
            ))}
          </Form.Select>
        </div>
        <div className="col-md-2">
          <Button type="submit" className="w-100">
            <i className="bi bi-search me-1" />
            Search
          </Button>
        </div>
      </Form>
      {loading ? (
        <LoadingSpinner />
      ) : (
        <DataTable
          rows={rows}
          rowKey={(r) => r.id}
          onRowClick={(r) => router.push(`/employee/expenses/${r.id}`)}
          columns={[
            { key: 'title', header: 'Title', render: (r) => r.title },
            {
              key: 'category',
              header: 'Category',
              render: (r) => formatCategory(r.category),
            },
            {
              key: 'date',
              header: 'Date',
              render: (r) => r.expenseDate?.slice(0, 10) ?? '—',
            },
            {
              key: 'job',
              header: 'Job',
              render: (r) => (r.job ? r.job.jobNumber : '—'),
            },
            {
              key: 'amount',
              header: 'Expense amount',
              render: (r) => formatMoney(r.expenseAmount),
            },
            {
              key: 'onHand',
              header: 'On hand',
              render: () => formatMoney(availableBalance),
            },
            {
              key: 'receipt',
              header: 'Receipt',
              render: (r) => (r.billFileName ? 'Yes' : 'No'),
            },
            {
              key: 'status',
              header: 'Status',
              render: (r) => <StatusBadge status={r.status} />,
            },
            {
              key: 'actions',
              header: '',
              render: (r) => (
                <div className="d-flex gap-2" onClick={(e) => e.stopPropagation()}>
                  <Link
                    href={`/employee/expenses/${r.id}`}
                    className="btn btn-sm btn-outline-secondary"
                  >
                    View
                  </Link>
                  {r.status !== ExpenseStatus.APPROVED &&
                  r.status !== ExpenseStatus.REJECTED &&
                  r.status !== ExpenseStatus.SETTLED ? (
                    <>
                      <Link
                        href={`/employee/expenses/${r.id}/edit`}
                        className="btn btn-sm btn-outline-primary"
                      >
                        Edit
                      </Link>
                      <Button
                        size="sm"
                        variant="outline-danger"
                        onClick={() => remove(r.id)}
                      >
                        Delete
                      </Button>
                    </>
                  ) : null}
                </div>
              ),
            },
          ]}
        />
      )}
      {totalPages > 1 ? (
        <Pagination className="mt-3 justify-content-center">
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
            <Pagination.Item key={p} active={p === page} onClick={() => setPage(p)}>
              {p}
            </Pagination.Item>
          ))}
        </Pagination>
      ) : null}
    </>
  );
}
