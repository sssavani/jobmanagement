'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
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

export default function TaskManagerCompletedPage() {
  const [tasks, setTasks] = useState<JobWorkTask[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        setTasks(await fetchTaskManagerMyWork(JobWorkTaskStatus.COMPLETED));
      } catch (e) {
        toast.error(getApiErrorMessage(e));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const jobs = useMemo(() => groupTasksByJob(tasks), [tasks]);

  return (
    <>
      <PageHeader
        title="Completed work"
        subtitle="Jobs with finished work types — open a job to review"
      />
      {loading ? (
        <LoadingSpinner />
      ) : (
        <DataTable
          rows={jobs}
          rowKey={(r: TaskManagerJobRow) => r.jobId}
          emptyTitle="No completed jobs"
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
              key: 'done',
              header: 'Completed work types',
              render: (r) => r.completedCount,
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
