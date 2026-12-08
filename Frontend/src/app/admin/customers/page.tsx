'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Pagination } from 'react-bootstrap';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { DataTable } from '@/components/ui/DataTable';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { SearchField } from '@/components/forms/SearchField';
import { fetchCustomers } from '@/lib/api/customers';
import type { Customer } from '@/types';
import { getApiErrorMessage } from '@/lib/errors';
import { formatCustomerLabel } from '@/lib/formatCustomer';

export default function CustomersPage() {
  const [rows, setRows] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchCustomers({ page, limit: 10, search: search || undefined });
      setRows(res.data);
      setTotalPages(res.meta.totalPages);
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <>
      <PageHeader
        title="Customers"
        subtitle="Customer master for job orders"
        actions={
          <Link href="/admin/customers/new" className="btn btn-primary">
            <i className="bi bi-plus-lg me-1" />
            Add customer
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
          placeholder="Search customers…"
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
              key: 'name',
              header: 'Customer',
              render: (r) => formatCustomerLabel(r),
            },
            {
              key: 'username',
              header: 'Username',
              render: (r) => r.username || '—',
            },
            { key: 'mobile', header: 'Mobile', render: (r) => r.mobile },
            {
              key: 'status',
              header: 'Status',
              render: (r) => <StatusBadge status={r.status} />,
            },
            {
              key: 'actions',
              header: '',
              render: (r) => (
                <Link
                  href={`/admin/customers/${r.id}/edit`}
                  className="btn btn-sm btn-outline-primary"
                >
                  Edit
                </Link>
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
