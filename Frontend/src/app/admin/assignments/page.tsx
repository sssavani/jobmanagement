'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Form } from 'react-bootstrap';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { DataTable } from '@/components/ui/DataTable';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { fetchJobs } from '@/lib/api/jobs';
import { fetchJobWorkTasks } from '@/lib/api/tasks';
import type { Job } from '@/types';
import { getApiErrorMessage } from '@/lib/errors';
import { formatCustomerLabel } from '@/lib/formatCustomer';

type JobAssignmentRow = Job & {
  totalTasks: number;
  assignedCount: number;
  unassignedCount: number;
};

export default function AssignmentsPage() {
  const [rows, setRows] = useState<JobAssignmentRow[]>([]);
  const [filter, setFilter] = useState<'all' | 'unassigned' | 'assigned'>('all');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const jobsRes = await fetchJobs({ limit: 100, sortBy: 'createdAt', sortOrder: 'DESC' });
      const mapped: JobAssignmentRow[] = await Promise.all(
        jobsRes.data.map(async (job) => {
          const tasks = await fetchJobWorkTasks(job.id);
          const assignedCount = tasks.filter((t) => {
            if (t.assignedEmployeeIds?.length) return true;
            if (t.assignedEmployees?.length) return true;
            return t.assignedEmployeeId != null;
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
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = rows.filter((r) => {
    if (filter === 'unassigned') return r.unassignedCount > 0;
    if (filter === 'assigned') return r.assignedCount > 0 && r.unassignedCount === 0;
    return true;
  });

  return (
    <>
      <PageHeader
        title="Assignments"
        subtitle="Assign one or more employees to each job work type"
      />
      <div className="mb-3" style={{ maxWidth: 280 }}>
        <Form.Select
          value={filter}
          onChange={(e) => setFilter(e.target.value as typeof filter)}
        >
          <option value="all">All jobs</option>
          <option value="unassigned">Has unassigned tasks</option>
          <option value="assigned">Fully assigned</option>
        </Form.Select>
      </div>
      {loading ? (
        <LoadingSpinner />
      ) : (
        <DataTable
          rows={filtered}
          rowKey={(r) => r.id}
          emptyTitle="No jobs match this filter"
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
              render: (r) => (
                <span>
                  {r.assignedCount}/{r.totalTasks} assigned
                  {r.unassignedCount > 0 ? (
                    <span className="text-warning ms-1">
                      ({r.unassignedCount} open)
                    </span>
                  ) : null}
                </span>
              ),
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
