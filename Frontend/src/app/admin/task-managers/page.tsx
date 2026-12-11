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
  deleteTaskManager,
  fetchTaskManagers,
  updateTaskManager,
} from '@/lib/api/taskManagers';
import type { TaskManager } from '@/types';
import { UserStatus } from '@/types';
import { getApiErrorMessage } from '@/lib/errors';

const PAGE_SIZE = 10;

export default function TaskManagersPage() {
  const [rows, setRows] = useState<TaskManager[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [deleting, setDeleting] = useState<TaskManager | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchTaskManagers({
        page,
        limit: PAGE_SIZE,
        search: search || undefined,
      });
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

  const toggleStatus = async (row: TaskManager) => {
    try {
      await updateTaskManager(row.id, {
        status:
          row.status === UserStatus.ACTIVE ? UserStatus.INACTIVE : UserStatus.ACTIVE,
      });
      toast.success('Status updated');
      load();
    } catch (e) {
      toast.error(getApiErrorMessage(e));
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
      await deleteTaskManager(deleting.id);
      toast.success('Task manager deleted');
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
        title="Task Managers"
        subtitle="Work assignment portal accounts"
        actions={
          <Link href="/admin/task-managers/new" className="btn btn-primary">
            <i className="bi bi-plus-lg me-1" />
            Add task manager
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
          placeholder="Search task managers…"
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
              key: 'sr',
              header: 'Sr. No',
              render: (_r, index) => (page - 1) * PAGE_SIZE + index + 1,
            },
            {
              key: 'name',
              header: 'Name',
              render: (r) => (
                <Link href={`/admin/task-managers/${r.id}`}>{r.name}</Link>
              ),
            },
            {
              key: 'user',
              header: 'Username',
              render: (r) => (
                <Link href={`/admin/task-managers/${r.id}`}>{r.username}</Link>
              ),
            },
            { key: 'mobile', header: 'Mobile', render: (r) => r.mobile },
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
                      href={`/admin/task-managers/${r.id}`}
                      className="btn btn-sm btn-outline-secondary"
                    >
                      View
                    </Link>
                    <Link
                      href={`/admin/task-managers/${r.id}/edit`}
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
                      variant="outline-danger"
                      disabled={locked}
                      title={
                        locked
                          ? 'Cannot delete while incomplete tasks are assigned'
                          : 'Delete task manager'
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
        title="Delete task manager"
        message={
          deleting
            ? `Delete "${deleting.name}" (${deleting.username})? This cannot be undone.`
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