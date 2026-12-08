'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Button, Form, Modal, Pagination } from 'react-bootstrap';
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
import { useAuth } from '@/contexts/AuthContext';

export default function EmployeesPage() {
  const { isSuperAdmin } = useAuth();
  const [rows, setRows] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [resetEmployee, setResetEmployee] = useState<Employee | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [resetBusy, setResetBusy] = useState(false);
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

  const resetPassword = async () => {
    if (!resetEmployee) return;
    if (newPassword.length < 8) {
      toast.error('Password must be at least 8 characters');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }
    setResetBusy(true);
    try {
      await updateEmployee(resetEmployee.id, { password: newPassword });
      toast.success(`Password reset for ${resetEmployee.username}`);
      setResetEmployee(null);
      setNewPassword('');
      setConfirmPassword('');
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    } finally {
      setResetBusy(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    if (deleting.canDelete === false || (deleting.incompleteTaskCount ?? 0) > 0) {
      toast.error(
        `Cannot delete "${deleting.name}" while they have incomplete assigned tasks.`,
      );
      setDeleting(null);
      return;
    }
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
        subtitle="Shop-floor workforce accounts"
        actions={
          <Link href="/admin/employees/new" className="btn btn-primary">
            <i className="bi bi-plus-lg me-1" />
            Add employee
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
            { key: 'code', header: 'Code', render: (r) => r.employeeCode },
            { key: 'name', header: 'Name', render: (r) => r.name },
            { key: 'dept', header: 'Department', render: (r) => r.department ?? '—' },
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
            { key: 'user', header: 'Username', render: (r) => r.username },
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
                    <Link
                      href={`/admin/employees/${r.id}/edit`}
                      className="btn btn-sm btn-outline-primary"
                    >
                      Edit
                    </Link>
                    <Button
                      size="sm"
                      variant="outline-secondary"
                      onClick={() => toggleStatus(r)}
                    >
                      {r.status === UserStatus.ACTIVE ? 'Deactivate' : 'Activate'}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline-warning"
                      onClick={() => {
                        setResetEmployee(r);
                        setNewPassword('');
                        setConfirmPassword('');
                      }}
                    >
                      Reset pwd
                    </Button>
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

      {resetEmployee ? (
        <Modal show onHide={() => setResetEmployee(null)} centered>
          <Modal.Header closeButton>
            <Modal.Title>Reset password</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <p className="small text-muted mb-3">
              Reset login password for <strong>{resetEmployee.username}</strong>
            </p>
            <Form.Group className="mb-3">
              <Form.Label>New password</Form.Label>
              <Form.Control
                type="password"
                placeholder="Min 8 characters"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </Form.Group>
            <Form.Group>
              <Form.Label>Confirm password</Form.Label>
              <Form.Control
                type="password"
                placeholder="Re-enter password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="outline-secondary" onClick={() => setResetEmployee(null)}>
              Cancel
            </Button>
            <Button onClick={resetPassword} disabled={resetBusy}>
              {resetBusy ? 'Saving…' : 'Reset'}
            </Button>
          </Modal.Footer>
        </Modal>
      ) : null}
    </>
  );
}
