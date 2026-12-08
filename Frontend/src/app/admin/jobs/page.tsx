'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Button, Form, Pagination } from 'react-bootstrap';
import { toast } from 'react-toastify';
import { format } from 'date-fns';
import { PageHeader } from '@/components/ui/PageHeader';
import { DataTable } from '@/components/ui/DataTable';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { JobProgressBar } from '@/components/ui/ProgressBar';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { deleteJob, fetchJobs } from '@/lib/api/jobs';
import type { Job } from '@/types';
import { getApiErrorMessage } from '@/lib/errors';
import { formatCustomerLabel } from '@/lib/formatCustomer';

const PAGE_SIZE = 10;

export default function JobsPage() {
  const [rows, setRows] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchInput, setSearchInput] = useState('');
  const [statusInput, setStatusInput] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [deleting, setDeleting] = useState<Job | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchJobs({
        page,
        limit: PAGE_SIZE,
        search: search || undefined,
        status: status || undefined,
      });
      setRows(res.data);
      setTotalPages(res.meta.totalPages);
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [page, search, status]);

  useEffect(() => {
    load();
  }, [load]);

  const confirmDelete = async () => {
    if (!deleting) return;
    if (deleting.canDelete === false || (deleting.assignedTaskCount ?? 0) > 0) {
      toast.error(
        `Cannot delete job "${deleting.jobNumber}" because work is already assigned to employee(s).`,
      );
      setDeleting(null);
      return;
    }
    setDeletingBusy(true);
    try {
      await deleteJob(deleting.id);
      toast.success(`Job ${deleting.jobNumber} deleted`);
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
        title="Jobs"
        subtitle="Production orders and completion tracking"
        actions={
          <Link href="/admin/jobs/new" className="btn btn-primary">
            <i className="bi bi-plus-lg me-1" />
            Add job
          </Link>
        }
      />
      <Form
        className="row g-2 mb-3 align-items-end"
        onSubmit={(e) => {
          e.preventDefault();
          setSearch(searchInput.trim());
          setStatus(statusInput);
          setPage(1);
        }}
      >
        <div className="col-md-4">
          <Form.Label>Search</Form.Label>
          <Form.Control
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search jobs…"
          />
        </div>
        <div className="col-md-3">
          <Form.Label>Status</Form.Label>
          <Form.Select
            value={statusInput}
            onChange={(e) => setStatusInput(e.target.value)}
          >
            <option value="">All statuses</option>
            {['PENDING', 'IN_PROGRESS', 'ON_HOLD', 'COMPLETED', 'CANCELLED'].map((s) => (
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
          emptyTitle="No jobs found"
          columns={[
            {
              key: 'sr',
              header: 'Sr. No',
              render: (_r, index) => (page - 1) * PAGE_SIZE + index + 1,
            },
            {
              key: 'num',
              header: 'Job #',
              render: (r) => (
                <Link href={`/admin/jobs/${r.id}`}>{r.jobNumber}</Link>
              ),
            },
            { key: 'title', header: 'Title', render: (r) => r.title },
            {
              key: 'customer',
              header: 'Customer',
              render: (r) => formatCustomerLabel(r.customer),
            },
            {
              key: 'priority',
              header: 'Priority',
              render: (r) => <StatusBadge status={r.priority} />,
            },
            {
              key: 'status',
              header: 'Status',
              render: (r) => <StatusBadge status={r.status} />,
            },
            {
              key: 'due',
              header: 'Due',
              render: (r) =>
                r.dueDate ? format(new Date(r.dueDate), 'dd MMM yyyy') : '—',
            },
            {
              key: 'progress',
              header: 'Progress',
              render: (r) => <JobProgressBar value={r.progress ?? 0} />,
            },
            {
              key: 'actions',
              header: 'Actions',
              render: (r) => {
                const locked =
                  r.canDelete === false || (r.assignedTaskCount ?? 0) > 0;
                return (
                  <div className="d-flex gap-1 justify-content-end flex-wrap">
                    <Link
                      href={`/admin/jobs/${r.id}`}
                      className="btn btn-sm btn-outline-secondary"
                    >
                      View
                    </Link>
                    <Link
                      href={`/admin/jobs/${r.id}/edit`}
                      className="btn btn-sm btn-outline-primary"
                    >
                      Edit
                    </Link>
                    <Button
                      size="sm"
                      variant="outline-danger"
                      disabled={locked}
                      title={
                        locked
                          ? 'Cannot delete: one or more tasks are assigned to employees'
                          : 'Delete job'
                      }
                      onClick={() => {
                        if (locked) {
                          toast.error(
                            `Cannot delete job "${r.jobNumber}" because ${(r.assignedTaskCount ?? 0)} work task(s) are already assigned to employee(s).`,
                          );
                          return;
                        }
                        setDeleting(r);
                      }}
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
        title="Delete job"
        message={
          deleting
            ? `Delete job "${deleting.jobNumber}" — ${deleting.title}? This cannot be undone.`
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
