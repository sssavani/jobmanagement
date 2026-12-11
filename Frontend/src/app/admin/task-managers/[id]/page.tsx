'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { Card } from 'react-bootstrap';
import { toast } from 'react-toastify';
import { format } from 'date-fns';
import { PageHeader } from '@/components/ui/PageHeader';
import { BackButton } from '@/components/ui/BackButton';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { fetchTaskManager } from '@/lib/api/taskManagers';
import { getApiErrorMessage } from '@/lib/errors';
import type { TaskManager } from '@/types';

export default function TaskManagerViewPage() {
  return (
    <Suspense fallback={<LoadingSpinner />}>
      <TaskManagerViewContent />
    </Suspense>
  );
}

function TaskManagerViewContent() {
  const router = useRouter();
  const params = useParams();
  const id = Number(params.id);
  const [row, setRow] = useState<TaskManager | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      setRow(await fetchTaskManager(id));
    } catch (e) {
      toast.error(getApiErrorMessage(e));
      router.push('/admin/task-managers');
    } finally {
      setLoading(false);
    }
  }, [id, router]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading || !row) return <LoadingSpinner />;

  return (
    <>
      <PageHeader
        title={row.name}
        subtitle={row.username}
        actions={
          <div className="d-flex gap-2 align-items-center flex-wrap">
            <StatusBadge status={row.status} />
            <Link
              href={`/admin/task-managers/${row.id}/edit`}
              className="btn btn-sm btn-outline-primary"
            >
              Edit
            </Link>
            <BackButton href="/admin/task-managers" />
          </div>
        }
      />

      <Card className="border-0 shadow-sm w-100">
        <Card.Body>
          <div className="mb-4">
            <div className="text-muted small text-uppercase">Task manager</div>
            <div className="fs-4 fw-semibold">{row.name}</div>
            <div className="text-muted">{row.username}</div>
          </div>

          <div className="d-flex flex-column gap-3">
            <DetailRow label="Username" value={row.username || '—'} />
            <DetailRow label="Mobile" value={row.mobile || '—'} />
            <DetailRow
              label="Status"
              value={<StatusBadge status={row.status} />}
            />
            <DetailRow
              label="Open tasks"
              value={row.incompleteTaskCount ?? 0}
            />
            <DetailRow
              label="Created"
              value={
                row.createdAt
                  ? format(new Date(row.createdAt), 'dd MMM yyyy HH:mm')
                  : '—'
              }
            />
          </div>
        </Card.Body>
      </Card>
    </>
  );
}

function DetailRow({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div>
      <div className="text-muted small text-uppercase">{label}</div>
      <div className="mt-1 fw-semibold">{value}</div>
    </div>
  );
}
