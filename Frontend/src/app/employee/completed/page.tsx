'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { PageHeader } from '@/components/ui/PageHeader';
import { DataTable } from '@/components/ui/DataTable';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { fetchMyWork } from '@/lib/api/employeeWork';
import type { JobWorkTask } from '@/types';
import { JobWorkTaskStatus } from '@/types';
import { getApiErrorMessage } from '@/lib/errors';
import { toast } from 'react-toastify';
import { format } from 'date-fns';

export default function CompletedWorkPage() {
  const [rows, setRows] = useState<JobWorkTask[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        setRows(await fetchMyWork(JobWorkTaskStatus.COMPLETED));
      } catch (e) {
        toast.error(getApiErrorMessage(e));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <>
      <PageHeader title="Completed work" subtitle="Finished assignments" />
      {loading ? (
        <LoadingSpinner />
      ) : (
        <DataTable
          rows={rows}
          rowKey={(r) => r.id}
          columns={[
            { key: 'job', header: 'Job', render: (r) => r.job?.jobNumber ?? r.jobId },
            { key: 'type', header: 'Work type', render: (r) => r.jobWorkType?.name ?? '—' },
            {
              key: 'done',
              header: 'Completed',
              render: (r) =>
                r.completedAt ? format(new Date(r.completedAt), 'dd MMM yyyy HH:mm') : '—',
            },
            {
              key: 'actions',
              header: '',
              render: (r) => (
                <Link
                  href={`/employee/my-work/${r.id}`}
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