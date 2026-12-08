'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Button, Pagination } from 'react-bootstrap';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { DataTable } from '@/components/ui/DataTable';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { SearchField } from '@/components/forms/SearchField';
import { deleteCredit, fetchBalances, fetchCredits } from '@/lib/api/finance';
import { formatMoney } from '@/lib/format';
import { getApiErrorMessage } from '@/lib/errors';
import type { CashCredit } from '@/types';

export default function AdminCashCreditsPage() {
  const [rows, setRows] = useState<CashCredit[]>([]);
  const [onHandByEmployee, setOnHandByEmployee] = useState<Record<number, number>>(
    {},
  );
  const [loading, setLoading] = useState(true);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [res, balances] = await Promise.all([
        fetchCredits({
          page,
          limit: 10,
          search: search || undefined,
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
  }, [page, search]);

  useEffect(() => {
    load();
  }, [load]);

  const remove = async (id: number) => {
    if (!confirm('Delete this cash credit?')) return;
    try {
      await deleteCredit(id);
      toast.success('Cash credit deleted');
      load();
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    }
  };

  return (
    <>
      <PageHeader
        title="Employee Cash Credit"
        subtitle="Admin credits money to employees"
        actions={
          <Link href="/admin/finance/credits/new" className="btn btn-primary">
            <i className="bi bi-plus-lg me-1" />
            Credit cash
          </Link>
        }
      />
      <div className="mb-3" style={{ maxWidth: 480 }}>
        <SearchField
          value={searchInput}
          onChange={setSearchInput}
          onSubmit={() => {
            setSearch(searchInput.trim());
            setPage(1);
          }}
          placeholder="Search credits…"
        />
      </div>
      {loading ? (
        <LoadingSpinner />
      ) : (
        <DataTable
          rows={rows}
          rowKey={(r) => r.id}
          columns={[
            {
              key: 'date',
              header: 'Date',
              render: (r) => r.creditDate?.slice(0, 10) ?? '—',
            },
            {
              key: 'employee',
              header: 'Employee',
              render: (r) =>
                r.employee
                  ? `${r.employee.name} (${r.employee.employeeCode})`
                  : `#${r.employeeId}`,
            },
            {
              key: 'amount',
              header: 'Credit amount',
              render: (r) => formatMoney(r.amount),
            },
            {
              key: 'onHand',
              header: 'On hand',
              render: (r) => formatMoney(onHandByEmployee[r.employeeId]),
            },
            {
              key: 'notes',
              header: 'Notes',
              render: (r) => r.notes || '—',
            },
            {
              key: 'actions',
              header: '',
              render: (r) => (
                <Button
                  size="sm"
                  variant="outline-danger"
                  onClick={() => remove(r.id)}
                >
                  Delete
                </Button>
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
