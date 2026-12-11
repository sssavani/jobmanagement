'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Button, Image, Pagination } from 'react-bootstrap';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { DataTable } from '@/components/ui/DataTable';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { SearchField } from '@/components/forms/SearchField';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import {
  deleteEmployee,
  fetchEmployees,
  updateEmployee,
} from '@/lib/api/employees';
import type { Employee } from '@/types';
import { UserStatus } from '@/types';
import { getApiErrorMessage } from '@/lib/errors';
import { employeePhotoUrl } from '@/lib/employeePhoto';
import { useAuth } from '@/contexts/AuthContext';

export default function EmployeesPage() {
  const { isSuperAdmin, can } = useAuth();
  const [rows, setRows] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [deleting, setDeleting] = useState<Employee | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchEmployees({ page, limit: 10, search: search || undefined });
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

  const toggleStatus = async (row: Employee) => {
    try {
      await updateEmployee(row.id, {
        status: row.status === UserStatus.ACTIVE ? UserStatus.INACTIVE : UserStatus.ACTIVE,
      });
      toast.success('Status updated');
      load();
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setDeletingBusy(true);
    try {
      await deleteEmployee(deleting.id);
      toast.success('Employee deleted');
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
        title="Employees"
        subtitle="HR records for salary and attendance"
        actions={
          can('employee.add') ? (
            <Link href="/admin/employees/new" className="btn btn-primary">
              <i className="bi bi-plus-lg me-1" />
              Add employee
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
          placeholder="Search employees…"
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
              key: 'photo',
              header: '',
              render: (r) => (
                <Image
                  src={employeePhotoUrl(r)}
                  alt={r.name}
                  roundedCircle
                  width={40}
                  height={40}
                  style={{ objectFit: 'cover' }}
                />
              ),
            },
            {
              key: 'code',
              header: 'Code',
              render: (r) => (
                <Link href={`/admin/employees/${r.id}`}>{r.employeeCode}</Link>
              ),
            },
            {
              key: 'name',
              header: 'Name',
              render: (r) => (
                <Link href={`/admin/employees/${r.id}`}>{r.name}</Link>
              ),
            },
            {
              key: 'gender',
              header: 'Gender',
              render: (r) =>
                r.gender === 'FEMALE'
                  ? 'Female'
                  : r.gender === 'MALE'
                    ? 'Male'
                    : '—',
            },
            ...(isSuperAdmin
              ? [
                  {
                    key: 'salary',
                    header: 'Salary',
                    render: (r: Employee) =>
                      `${r.salaryType ?? 'DAILY'} / ${Number(r.salaryAmount ?? 0)}`,
                  },
                ]
              : []),
            {
              key: 'status',
              header: 'Status',
              render: (r) => <StatusBadge status={r.status} />,
            },
            {
              key: 'openTasks',
              header: 'Open tasks',
              render: (r) => r.incompleteTaskCount ?? 0,
            },
            {
              key: 'actions',
              header: '',
              render: (r) => {
                const locked =
                  r.canDelete === false || (r.incompleteTaskCount ?? 0) > 0;
                return (
                  <div className="d-flex gap-1 justify-content-end flex-wrap">
                    {can('employee.view') ? (
                      <Link
                        href={`/admin/employees/${r.id}`}
                        className="btn btn-sm btn-outline-secondary"
                      >
                        View
                      </Link>
                    ) : null}
                    {can('employee.update') ? (
                      <Link
                        href={`/admin/employees/${r.id}/edit`}
                        className="btn btn-sm btn-outline-primary"
                      >
                        Edit
                      </Link>
                    ) : null}
                    {can('employee.deactivate') ? (
                      <Button
                        size="sm"
                        variant="outline-secondary"
                        onClick={() => toggleStatus(r)}
                      >
                        {r.status === UserStatus.ACTIVE
                          ? 'Deactivate'
                          : 'Activate'}
                      </Button>
                    ) : null}
                    {can('employee.delete') ? (
                      <Button
                        size="sm"
                        variant="outline-danger"
                        disabled={locked}
                        title={
                          locked
                            ? 'Cannot delete while incomplete tasks are assigned'
                            : 'Delete employee'
                        }
                        onClick={() => setDeleting(r)}
                      >
                        Delete
                      </Button>
                    ) : null}
                  </div>
                );
              },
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

      <ConfirmModal
        show={!!deleting}
        title="Delete employee"
        message={
          deleting
            ? `Delete "${deleting.name}" (${deleting.employeeCode})? This cannot be undone.`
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
