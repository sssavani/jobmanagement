'use client';

import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Card } from 'react-bootstrap';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { BackButton } from '@/components/ui/BackButton';
import { DataTable } from '@/components/ui/DataTable';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { JobTypesDetailCard } from '@/components/jobs/JobTypesDetailCard';
import { fetchTaskManagerMyWork } from '@/lib/api/taskManagerWork';
import type { JobWorkTask } from '@/types';
import { JobWorkTaskStatus } from '@/types';
import { getApiErrorMessage } from '@/lib/errors';
import { formatCustomerLabel } from '@/lib/formatCustomer';

export default function TaskManagerJobWorkPage() {
  return (
    <Suspense fallback={<LoadingSpinner />}>
      <TaskManagerJobWorkContent />
    </Suspense>
  );
}

function TaskManagerJobWorkContent() {
  const params = useParams();
  const jobId = Number(params.jobId);
  const [tasks, setTasks] = useState<JobWorkTask[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!jobId) return;
    setLoading(true);
    try {
      const all = await fetchTaskManagerMyWork();
      setTasks(all.filter((t) => t.jobId === jobId));
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [jobId]);

  useEffect(() => {
    load();
  }, [load]);

  const job = useMemo(() => tasks[0]?.job ?? null, [tasks]);

  const ordered = useMemo(
    () =>
      [...tasks].sort(
        (a, b) =>
          (a.sequence ?? 0) - (b.sequence ?? 0) ||
          (a.jobWorkType?.sequence ?? 0) - (b.jobWorkType?.sequence ?? 0),
      ),
    [tasks],
  );

  if (loading) return <LoadingSpinner />;

  if (!tasks.length) {
    return (
      <>
        <PageHeader
          title="Job work"
          subtitle="No work types found for this job"
          actions={<BackButton href="/task-manager/my-work" />}
        />
      </>
    );
  }

  return (
    <>
      <PageHeader
        title={`${job?.jobNumber ?? jobId} — ${job?.title ?? 'Job'}`}
        subtitle={formatCustomerLabel(job?.customer, '')}
        actions={<BackButton href="/task-manager/my-work" />}
      />

      <Card className="border-0 shadow-sm mb-3">
        <Card.Body>
          <div className="row g-2">
            <div className="col-md-6">
              <div className="text-muted small text-uppercase">Customer</div>
              <div className="fw-semibold">
                {formatCustomerLabel(job?.customer)}
              </div>
            </div>
            <div className="col-md-6">
              <div className="text-muted small text-uppercase">Remarks</div>
              <div className="fw-semibold">
                {job?.description?.trim() ? job.description : '—'}
              </div>
            </div>
          </div>
        </Card.Body>
      </Card>

      <JobTypesDetailCard job={job} className="mb-3" />

      <Card className="border-0 shadow-sm">
        <Card.Header className="bg-white fw-semibold">
          Work types ({ordered.length})
        </Card.Header>
        <DataTable
          rows={ordered}
          rowKey={(r) => r.id}
          emptyTitle="No work types"
          columns={[
            {
              key: 'seq',
              header: 'Step',
              render: (r) => r.sequence,
            },
            {
              key: 'type',
              header: 'Work type',
              render: (r) => r.jobWorkType?.name ?? '—',
            },
            {
              key: 'overall',
              header: 'Overall status',
              render: (r) => <StatusBadge status={r.status} />,
            },
            {
              key: 'mine',
              header: 'My status',
              render: (r) => (
                <StatusBadge status={r.myStatus ?? JobWorkTaskStatus.PENDING} />
              ),
            },
            {
              key: 'actions',
              header: '',
              render: (r) => (
                <Link
                  href={`/task-manager/my-work/${r.id}`}
                  className="btn btn-sm btn-outline-primary"
                >
                  Open
                </Link>
              ),
            },
          ]}
        />
      </Card>
    </>
  );
}
