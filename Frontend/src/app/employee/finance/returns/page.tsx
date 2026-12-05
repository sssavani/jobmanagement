'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Button, Pagination } from 'react-bootstrap';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { DataTable } from '@/components/ui/DataTable';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import {
  deleteMyReturn,
  fetchMyBalance,
  fetchMyReturns,
} from '@/lib/api/finance';
import { formatMoney } from '@/lib/format';
import { getApiErrorMessage } from '@/lib/errors';
import {
  CashReturnStatus,
  type CashReturn,
  type EmployeeBalance,
} from '@/types';

export default function EmployeeCashReturnPage() {
  const [rows, setRows] = useState<CashReturn[]>([]);
  const [balance, setBalance] = useState<EmployeeBalance | null>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [b, res] = await Promise.all([
        fetchMyBalance(),
        fetchMyReturns({ page, limit: 10 }),
      ]);
      setBalance(b);
      setRows(res.data);
      setTotalPages(res.meta.totalPages);
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    load();
  }, [load]);

  const remove = async (id: number) => {
    if (!confirm('Delete this cash return?')) return;
    try {
      await deleteMyReturn(id);
      toast.success('Cash return deleted');
      load();
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    }
  };

  return (
    <>
      <PageHeader
        title="Cash Return"
        subtitle="Return unused cash to admin"
        actions={
          <Link href="/employee/finance/returns/new" className="btn btn-primary">
            <i className="bi bi-plus-lg me-1" />
            Return cash
          </Link>
        }
      />
      {balance ? (
        <p className="text-muted mb-3">
          Available balance: <strong>{formatMoney(balance.availableBalance)}</strong>
        </p>
      ) : null}
      {loading ? (
        <LoadingSpinner />
      ) : (
        <DataTable
          rows={rows}
          rowKey={(r) => r.id}
          emptyTitle="No cash returns yet"
          columns={[
            {
              key: 'date',
              header: 'Date',
              render: (r) => r.returnDate?.slice(0, 10) ?? '—',
            },
            {
              key: 'amount',
              header: 'Return amount',
              render: (r) => formatMoney(r.amount),
            },
            {
              key: 'onHand',
              header: 'On hand',
              render: () => formatMoney(balance?.availableBalance),
            },
            {
              key: 'notes',
              header: 'Notes',
              render: (r) => r.notes || '—',
            },
            {
              key: 'status',
              header: 'Status',
              render: (r) => <StatusBadge status={r.status} />,
            },
            {
              key: 'actions',
              header: '',
              render: (r) =>
                r.status === CashReturnStatus.PENDING ? (
                  <Button
                    size="sm"
                    variant="outline-danger"
                    onClick={() => remove(r.id)}
                  >
                    Delete
                  </Button>
                ) : null,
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
