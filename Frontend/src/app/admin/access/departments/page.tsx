'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Button, Pagination } from 'react-bootstrap';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { DataTable } from '@/components/ui/DataTable';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { SearchField } from '@/components/forms/SearchField';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import {
  deleteDepartment,
  fetchDepartments,
} from '@/lib/api/access';
import type { Department } from '@/types';
import { getApiErrorMessage } from '@/lib/errors';
import { useAuth } from '@/contexts/AuthContext';

export default function DepartmentsPage() {
  const { can } = useAuth();
  const [rows, setRows] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [deleting, setDeleting] = useState<Department | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);

  const load = useCallback(async () => {
    if (!can('access.departments.view')) return;
    setLoading(true);
    try {
      const res = await fetchDepartments({
        page,
        limit: 10,
        search: search || undefined,
      });
      setRows(res.data);
      setTotalPages(res.meta.totalPages);
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [page, search, can]);

  useEffect(() => {
    load();
  }, [load]);

  if (!can('access.departments.view')) {
    return (
      <PageHeader
        title="Access denied"
        subtitle="You do not have permission to view departments"
      />
    );
  }

  const confirmDelete = async () => {
    if (!deleting) return;
    setDeletingBusy(true);
    try {
      await deleteDepartment(deleting.id);
      toast.success('Department deleted');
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
        title="Departments"
        subtitle="Assign privileges to departments for admin users"
        actions={
          can('access.departments.add') ? (
            <Link
              href="/admin/access/departments/new"
              className="btn btn-primary"
            >
              <i className="bi bi-plus-lg me-1" />
              Add department
            </Link>
          ) : null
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
          placeholder="Search departments…"
        />
      </div>
      {loading ? (
        <LoadingSpinner />
      ) : (
        <DataTable
          rows={rows}
          rowKey={(r) => r.id}
          emptyTitle="No departments found"
          columns={[
            { key: 'name', header: 'Name', render: (r) => r.name },
            {
              key: 'desc',
              header: 'Description',
              render: (r) => r.description || '—',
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
                <div className="d-flex gap-1 justify-content-end flex-wrap">
                  {can('access.departments.manage_privileges') ? (
                    <Link
                      href={`/admin/access/departments/${r.id}/privileges`}
                      className="btn btn-sm btn-outline-primary"
                    >
                      Privileges
                    </Link>
                  ) : null}
                  {can('access.departments.update') ? (
                    <Link
                      href={`/admin/access/departments/${r.id}/edit`}
                      className="btn btn-sm btn-outline-secondary"
                    >
                      Edit
                    </Link>
                  ) : null}
                  {can('access.departments.delete') ? (
                    <Button
                      size="sm"
                      variant="outline-danger"
                      onClick={() => setDeleting(r)}
                    >
                      Delete
                    </Button>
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
            <Pagination.Item
              key={p}
              active={p === page}
              onClick={() => setPage(p)}
            >
              {p}
            </Pagination.Item>
          ))}
        </Pagination>
      ) : null}

      <ConfirmModal
        show={!!deleting}
        title="Delete department"
        message={
          deleting
            ? `Delete "${deleting.name}"? Admin users must be unassigned first.`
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
