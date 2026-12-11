'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Button, Form, Pagination } from 'react-bootstrap';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { DataTable } from '@/components/ui/DataTable';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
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
  const [searchInput, setSearchInput] = useState('');
  const [statusInput, setStatusInput] = useState<ExpenseStatus | ''>('');
  const [categoryInput, setCategoryInput] = useState('');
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
        actions={
          <Link href="/admin/expenses/new" className="btn btn-primary">
            <i className="bi bi-plus-lg me-1" />
            Add expense
          </Link>
        }
      />
      <Form autoComplete="off"
        className="row g-2 mb-3 align-items-end"
        onSubmit={(e) => {
          e.preventDefault();
          setSearch(searchInput.trim());
          setCategory(categoryInput);
          setStatus(statusInput);
          setPage(1);
        }}
      >
        <div className="col-md-4">
          <Form.Label>Search</Form.Label>
          <Form.Control
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search expenses…"
          />
        </div>
        <div className="col-md-3">
          <Form.Label>Category</Form.Label>
          <Form.Select
            value={categoryInput}
            onChange={(e) => setCategoryInput(e.target.value)}
          >
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.code}>
                {c.name}
              </option>
            ))}
          </Form.Select>
        </div>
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
