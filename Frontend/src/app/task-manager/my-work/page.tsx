'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Button, Form } from 'react-bootstrap';
import { PageHeader } from '@/components/ui/PageHeader';
import { DataTable } from '@/components/ui/DataTable';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { formatJobTypeNames } from '@/components/jobs/JobTypesDetailCard';
import { fetchTaskManagerMyWork } from '@/lib/api/taskManagerWork';
import { groupTasksByJob, type TaskManagerJobRow } from '@/lib/taskManagerJobs';
import type { JobWorkTask } from '@/types';
import { JobWorkTaskStatus } from '@/types';
import { getApiErrorMessage } from '@/lib/errors';
import { formatCustomerLabel } from '@/lib/formatCustomer';
import { toast } from 'react-toastify';

export default function TaskManagerMyWorkPage() {
  const [tasks, setTasks] = useState<JobWorkTask[]>([]);
  const [statusInput, setStatusInput] = useState<JobWorkTaskStatus | ''>('');
  const [status, setStatus] = useState<JobWorkTaskStatus | ''>('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setTasks(await fetchTaskManagerMyWork(status || undefined));
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => {
    load();
  }, [load]);

  const jobs = useMemo(() => groupTasksByJob(tasks), [tasks]);

  return (
    <>
      <PageHeader
        title="My work"
        subtitle="Jobs assigned to you — open a job to see work types"
      />
      <Form
        autoComplete="off"
        className="row g-2 mb-3 align-items-end"
        onSubmit={(e) => {
          e.preventDefault();
          setStatus(statusInput);
        }}
      >
        <div className="col-md-3">
          <Form.Label>Work status filter</Form.Label>
          <Form.Select
            value={statusInput}
            onChange={(e) =>
              setStatusInput(e.target.value as JobWorkTaskStatus | '')
            }
          >
            <option value="">All statuses</option>
            {['PENDING', 'IN_PROGRESS', 'ON_HOLD', 'COMPLETED'].map((s) => (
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
          rows={jobs}
          rowKey={(r: TaskManagerJobRow) => r.jobId}
          emptyTitle="No jobs assigned"
          columns={[
            {
              key: 'job',
              header: 'Job #',
              render: (r) => r.job?.jobNumber ?? r.jobId,
            },
            {
              key: 'title',
              header: 'Title',
              render: (r) => r.job?.title ?? '—',
            },
            {
              key: 'jobType',
              header: 'Job Type',
              render: (r) => formatJobTypeNames(r.job),
            },
            {
              key: 'customer',
              header: 'Customer',
              render: (r) => formatCustomerLabel(r.job?.customer),
            },
            {
              key: 'workTypes',
              header: 'Work types',
              render: (r) => r.workTypeCount,
            },
            {
              key: 'progress',
              header: 'Open / Done',
              render: (r) => `${r.openCount} / ${r.completedCount}`,
            },
            {
              key: 'actions',
              header: '',
              render: (r) => (
                <Link
                  href={`/task-manager/my-work/jobs/${r.jobId}`}
                  className="btn btn-sm btn-outline-secondary"
                >
                  View
                </Link>
              ),
            },
          ]}
        />
      )}
    </>
  );
}
