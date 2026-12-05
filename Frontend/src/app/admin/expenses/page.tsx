'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Button, Form, Pagination } from 'react-bootstrap';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { DataTable } from '@/components/ui/DataTable';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { SearchField } from '@/components/forms/SearchField';
import { deleteExpense, fetchExpenses } from '@/lib/api/expenses';
import { fetchExpenseCategories } from '@/lib/api/expenseCategories';
import { fetchBalances } from '@/lib/api/finance';
import { formatCategory, formatMoney } from '@/lib/format';
import type { Expense, ExpenseCategoryMaster } from '@/types';
import { ExpenseStatus } from '@/types';
import { getApiErrorMessage } from '@/lib/errors';

export default function ExpensesPage() {
  const [rows, setRows] = useState<Expense[]>([]);
  const [categories, setCategories] = useState<ExpenseCategoryMaster[]>([]);
  const [onHandByEmployee, setOnHandByEmployee] = useState<Record<number, number>>(
    {},
  );
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<ExpenseStatus | ''>('');
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [res, balances] = await Promise.all([
        fetchExpenses({
          page,
          limit: 10,
          search: search || undefined,
          status: status || undefined,
          category: category || undefined,
        }),
        fetchBalances(),
      ]);
      setRows(res.data);
      setTotalPages(res.meta.totalPages);
      setOnHandByEmployee(
        Object.fromEntries(
          balances.map((b) => [b.employeeId, b.availableBalance]),
        ),
      );
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [page, search, status, category]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    (async () => {
      try {
        setCategories(await fetchExpenseCategories());
      } catch {
        setCategories([]);
      }
    })();
  }, []);

  const categoryLabel = (code: string) =>
    categories.find((c) => c.code === code)?.name ?? formatCategory(code);

  const remove = async (id: number) => {
    if (!confirm('Delete this expense?')) return;
    try {
      await deleteExpense(id);
      toast.success('Expense deleted');
      load();
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    }
  };

  return (
    <>
      <PageHeader
        title="Employee Expenses"
        subtitle="Track expenses entered by employees against their cash"
      />
      <div className="d-flex flex-wrap gap-2 mb-3">
        <div style={{ maxWidth: 320, flex: 1 }}>
          <SearchField
            value={search}
            onChange={setSearch}
            onSubmit={() => {
              setPage(1);
              load();
            }}
          />
        </div>
        <Form.Select
          style={{ maxWidth: 200 }}
          value={category}
          onChange={(e) => {
            setCategory(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.code}>
              {c.name}
            </option>
          ))}
        </Form.Select>
        <Form.Select
          style={{ maxWidth: 220 }}
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as ExpenseStatus | '');
            setPage(1);
          }}
        >
          <option value="">All statuses</option>
          {Object.values(ExpenseStatus).map((s) => (
            <option key={s} value={s}>
              {s.replace(/_/g, ' ')}
            </option>
          ))}
        </Form.Select>
      </div>
      {loading ? (
        <LoadingSpinner />
      ) : (
        <DataTable
          rows={rows}
          rowKey={(r) => r.id}
          columns={[
            { key: 'title', header: 'Title', render: (r) => r.title },
            {
              key: 'category',
              header: 'Category',
              render: (r) => categoryLabel(r.category),
            },
            {
              key: 'date',
              header: 'Date',
              render: (r) => r.expenseDate?.slice(0, 10) ?? '—',
            },
            {
              key: 'employee',
              header: 'Employee',
              render: (r) =>
                r.employee
                  ? `${r.employee.name} (${r.employee.employeeCode})`
                  : `Employee #${r.employeeId}`,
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
              render: (r) => formatMoney(onHandByEmployee[r.employeeId]),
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
                <div className="d-flex gap-2">
                  <Link
                    href={`/admin/expenses/${r.id}/edit`}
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
