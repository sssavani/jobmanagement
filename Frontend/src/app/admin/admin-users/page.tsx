'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Button, Modal, Form, Pagination } from 'react-bootstrap';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { DataTable } from '@/components/ui/DataTable';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { SearchField } from '@/components/forms/SearchField';
import {
  fetchAdminUsers,
  resetAdminPassword,
  updateAdminUser,
} from '@/lib/api/adminUsers';
import type { AdminUser } from '@/types';
import { UserStatus } from '@/types';
import { getApiErrorMessage } from '@/lib/errors';
import { useAuth } from '@/contexts/AuthContext';

export default function AdminUsersPage() {
  const { can } = useAuth();
  const [rows, setRows] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [resetId, setResetId] = useState<number | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmResetPassword, setConfirmResetPassword] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchAdminUsers({ page, limit: 10, search: search || undefined });
      setRows(res.data);
      setTotalPages(res.meta.totalPages);
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    if (can('admin_users.view')) load();
  }, [load, can]);

  const toggleStatus = async (row: AdminUser) => {
    try {
      await updateAdminUser(row.id, {
        status: row.status === UserStatus.ACTIVE ? UserStatus.INACTIVE : UserStatus.ACTIVE,
      });
      toast.success('Status updated');
      load();
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    }
  };

  if (!can('admin_users.view')) {
    return (
      <PageHeader
        title="Access denied"
        subtitle="You do not have permission to view admin users"
      />
    );
  }

  return (
    <>
      <PageHeader
        title="Admin Users"
        subtitle="Manage system administrators"
        actions={
          can('admin_users.add') ? (
            <Link href="/admin/admin-users/new" className="btn btn-primary">
              <i className="bi bi-plus-lg me-1" />
              Add User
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
          placeholder="Search admin users…"
        />
      </div>
      {loading ? (
        <LoadingSpinner />
      ) : (
        <DataTable
          rows={rows}
          rowKey={(r) => r.id}
          columns={[
            { key: 'name', header: 'Name', render: (r) => r.name },
            { key: 'user', header: 'Username', render: (r) => r.username },
            { key: 'role', header: 'Role', render: (r) => r.role?.name ?? r.roleId },
            {
              key: 'dept',
              header: 'Department',
              render: (r) => r.department?.name ?? '—',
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
                  {can('admin_users.update') ? (
                    <Link
                      href={`/admin/admin-users/${r.id}/edit`}
                      className="btn btn-sm btn-outline-primary"
                    >
                      Edit
                    </Link>
                  ) : null}
                  {can('admin_users.deactivate') ? (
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
                  {can('admin_users.reset_pwd') ? (
                    <Button
                      size="sm"
                      variant="outline-warning"
                      onClick={() => {
                        setResetId(r.id);
                        setNewPassword('');
                        setConfirmResetPassword('');
                      }}
                    >
                      Reset pwd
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
            <Pagination.Item key={p} active={p === page} onClick={() => setPage(p)}>
              {p}
            </Pagination.Item>
          ))}
        </Pagination>
      ) : null}

      {resetId !== null ? (
        <Modal show onHide={() => setResetId(null)} centered>
          <Modal.Header closeButton>
            <Modal.Title>Reset password</Modal.Title>
          </Modal.Header>
          <Modal.Body>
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
                value={confirmResetPassword}
                onChange={(e) => setConfirmResetPassword(e.target.value)}
              />
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button onClick={() => setResetId(null)} variant="outline-secondary">
              Cancel
            </Button>
            <Button
              onClick={async () => {
                if (!resetId) return;
                if (newPassword.length < 8) {
                  toast.error('Password must be at least 8 characters');
                  return;
                }
                if (newPassword !== confirmResetPassword) {
                  toast.error('Passwords do not match');
                  return;
                }
                try {
                  await resetAdminPassword(resetId, newPassword);
                  toast.success('Password reset');
                  setResetId(null);
                  setNewPassword('');
                  setConfirmResetPassword('');
                } catch (e) {
                  toast.error(getApiErrorMessage(e));
                }
              }}
            >
              Reset
            </Button>
          </Modal.Footer>
        </Modal>
      ) : null}
    </>
  );
}
