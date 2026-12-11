'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Button, Form } from 'react-bootstrap';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { DataTable } from '@/components/ui/DataTable';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { fetchJobs } from '@/lib/api/jobs';
import { fetchJobWorkTasks } from '@/lib/api/tasks';
import type { Job } from '@/types';
import { JobStatus } from '@/types';
import { getApiErrorMessage } from '@/lib/errors';
import { formatCustomerLabel } from '@/lib/formatCustomer';

type AssignmentFilter = 'needs' | 'all';

type JobAssignmentRow = Job & {
  totalTasks: number;
  assignedCount: number;
  unassignedCount: number;
};

const JOB_STATUSES = [
  JobStatus.PENDING,
  JobStatus.IN_PROGRESS,
  JobStatus.ON_HOLD,
  JobStatus.CANCELLED,
];

export default function AssignmentsPage() {
  const [rows, setRows] = useState<JobAssignmentRow[]>([]);
  const [searchInput, setSearchInput] = useState('');
  const [statusInput, setStatusInput] = useState('');
  const [assignmentInput, setAssignmentInput] =
    useState<AssignmentFilter>('all');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [assignmentFilter, setAssignmentFilter] =
    useState<AssignmentFilter>('all');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const jobsRes = await fetchJobs({
        limit: 100,
        sortBy: 'createdAt',
        sortOrder: 'DESC',
        search: search || undefined,
        status: status || undefined,
      });
      const openJobs = jobsRes.data.filter(
        (job) => job.status !== JobStatus.COMPLETED,
      );
      const mapped: JobAssignmentRow[] = await Promise.all(
        openJobs.map(async (job) => {
          const tasks = await fetchJobWorkTasks(job.id);
          const assignedCount = tasks.filter((t) => {
            if (t.assignedTaskManagerIds?.length) return true;
            if (t.assignedTaskManagers?.length) return true;
            return t.assignedTaskManagerId != null;
          }).length;
          return {
            ...job,
            totalTasks: tasks.length,
            assignedCount,
            unassignedCount: tasks.length - assignedCount,
          };
        }),
      );
      setRows(mapped);
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [search, status]);

  useEffect(() => {
    load();
  }, [load]);

  const applyFilters = (e?: React.FormEvent) => {
    e?.preventDefault();
    setSearch(searchInput.trim());
    setStatus(statusInput);
    setAssignmentFilter(assignmentInput);
  };

  const filtered = useMemo(() => {
    if (assignmentFilter === 'needs') {
      return rows.filter((r) => r.unassignedCount > 0);
    }
    return rows;
  }, [rows, assignmentFilter]);

  return (
    <>
      <PageHeader
        title="Assignments"
        subtitle="Pick a job, then assign task managers to its work types"
      />

      <Form autoComplete="off" onSubmit={applyFilters} className="row g-2 mb-3 align-items-end">
        <div className="col-md-4">
          <Form.Label>Search</Form.Label>
          <Form.Control
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Job #, title, customer…"
          />
        </div>
        <div className="col-md-3">
          <Form.Label>Job status</Form.Label>
          <Form.Select
            value={statusInput}
            onChange={(e) => setStatusInput(e.target.value)}
            aria-label="Job status"
          >
            <option value="">All job statuses</option>
            {JOB_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s.replace(/_/g, ' ')}
              </option>
            ))}
          </Form.Select>
        </div>
        <div className="col-md-3">
          <Form.Label>Assignments</Form.Label>
          <Form.Select
            value={assignmentInput}
            onChange={(e) =>
              setAssignmentInput(e.target.value as AssignmentFilter)
            }
            aria-label="Assignments filter"
          >
            <option value="all">All</option>
            <option value="needs">Needs assignment</option>
          </Form.Select>
        </div>
        <div className="col-md-2">
          <Button type="submit" className="w-100">
            <i className="bi bi-search me-1" />
            Search
          </Button>
        </div>
      </Form>

      <div className="text-muted small mb-3">
        {filtered.length} job{filtered.length === 1 ? '' : 's'}
        {rows.length !== filtered.length ? ` of ${rows.length}` : ''}
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : (
        <DataTable
          rows={filtered}
          rowKey={(r) => r.id}
          emptyTitle="No jobs match these filters"
          columns={[
            {
              key: 'sr',
              header: 'Sr. No',
              render: (_r, index) => index + 1,
            },
            {
              key: 'job',
              header: 'Job',
              render: (r) => (
                <div>
                  <Link href={`/admin/jobs/${r.id}`}>{r.jobNumber}</Link>
                  <div className="small text-muted">{r.title}</div>
                </div>
              ),
            },
            {
              key: 'customer',
              header: 'Customer',
              render: (r) => formatCustomerLabel(r.customer),
            },
            {
              key: 'status',
              header: 'Status',
              render: (r) => <StatusBadge status={r.status} />,
            },
            {
              key: 'tasks',
              header: 'Tasks',
              render: (r) =>
                `${r.assignedCount} of ${r.totalTasks} assigned`,
            },
            {
              key: 'actions',
              header: 'Actions',
              render: (r) => (
                <Link
                  href={`/admin/assignments/${r.id}`}
                  className="btn btn-sm btn-primary"
                >
                  Assign
                </Link>
              ),
            },
          ]}
        />
      )}
    </>
  );
}
