'use client';

import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Button, Card } from 'react-bootstrap';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { BackButton } from '@/components/ui/BackButton';
import { DataTable } from '@/components/ui/DataTable';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import {
  downloadJobAttachment,
  fetchJobAttachments,
} from '@/lib/api/attachments';
import { fetchTaskManagerJobWork } from '@/lib/api/taskManagerWork';
import type { JobAttachment, JobWorkTask } from '@/types';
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
  const [attachments, setAttachments] = useState<JobAttachment[]>([]);
  const [downloadingId, setDownloadingId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!jobId) return;
    setLoading(true);
    try {
      const jobTasks = await fetchTaskManagerJobWork(jobId);
      setTasks(jobTasks);
      const fromJob =
        jobTasks[0]?.job?.attachmentSummary?.attachments ??
        jobTasks[0]?.job?.attachments ??
        [];
      if (fromJob.length) {
        setAttachments(fromJob);
      } else {
        try {
          setAttachments(await fetchJobAttachments(jobId));
        } catch {
          setAttachments([]);
        }
      }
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

  const onDownload = async (attachment: JobAttachment) => {
    setDownloadingId(attachment.id);
    try {
      await downloadJobAttachment(jobId, attachment.id, attachment.fileName);
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    } finally {
      setDownloadingId(null);
    }
  };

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

      <Card className="border-0 shadow-sm mb-3">
        <Card.Header className="bg-white fw-semibold">
          Documents
          {attachments.length ? ` (${attachments.length})` : ''}
        </Card.Header>
        <Card.Body>
          {attachments.length ? (
            <div className="d-flex flex-column gap-2">
              {attachments.map((a) => (
                <div
                  key={a.id}
                  className="d-flex justify-content-between align-items-center gap-2 border rounded px-3 py-2"
                >
                  <div className="small text-break">
                    <i className="bi bi-paperclip me-2 text-muted" />
                    {a.fileName}
                  </div>
                  <Button
                    size="sm"
                    variant="outline-secondary"
                    disabled={downloadingId === a.id}
                    onClick={() => onDownload(a)}
                  >
                    <i className="bi bi-download me-1" />
                    {downloadingId === a.id ? 'Downloading…' : 'Download'}
                  </Button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-muted small mb-0">No documents attached.</p>
          )}
        </Card.Body>
      </Card>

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
              header: 'Sr. No',
              render: (_r, index) => index + 1,
            },
            {
              key: 'type',
              header: 'Work type',
              render: (r) => r.jobWorkType?.name ?? '—',
            },
            {
              key: 'description',
              header: 'Description',
              render: (r) =>
                r.description?.trim() ? (
                  <span style={{ whiteSpace: 'pre-wrap' }}>
                    {r.description}
                  </span>
                ) : (
                  '—'
                ),
            },
            {
              key: 'taskManager',
              header: 'Task manager',
              render: (r) => {
                const names = (r.assignedTaskManagers ?? [])
                  .map((tm) => tm.name)
                  .filter(Boolean);
                return names.length ? names.join(', ') : 'Unassigned';
              },
            },
            {
              key: 'download',
              header: 'Download',
              render: (r) =>
                r.workAttachments?.length ? (
                  <div className="d-flex flex-column gap-1">
                    {r.workAttachments.map((a) => (
                      <Button
                        key={a.id}
                        size="sm"
                        variant="outline-secondary"
                        className="text-start text-truncate"
                        style={{ maxWidth: 240 }}
                        title={`${a.fileName} — uploaded by ${
                          a.uploadedByType === 'ADMIN'
                            ? 'Admin'
                            : a.uploadedByType === 'TASK_MANAGER'
                              ? 'Task manager'
                              : 'user'
                        }`}
                        disabled={downloadingId === a.id}
                        onClick={() => onDownload(a)}
                      >
                        <i className="bi bi-download me-1" />
                        {a.fileName}
                      </Button>
                    ))}
                  </div>
                ) : (
                  <span className="text-muted small">—</span>
                ),
            },
            {
              key: 'overall',
              header: 'Overall status',
              render: (r) => <StatusBadge status={r.status} />,
            },
            {
              key: 'mine',
              header: 'My status',
              render: (r) =>
                r.isAssignedToMe ? (
                  <StatusBadge
                    status={r.myStatus ?? JobWorkTaskStatus.PENDING}
                  />
                ) : (
                  <span className="text-muted small">Not assigned to you</span>
                ),
            },
            {
              key: 'remark',
              header: 'Remark',
              render: (r) => (r.remarks?.trim() ? r.remarks : '—'),
            },
            {
              key: 'rework',
              header: 'Rework remark',
              render: (r) =>
                r.reworkRemarks?.trim() ? r.reworkRemarks : '—',
            },
            {
              key: 'actions',
              header: '',
              render: (r) =>
                r.isAssignedToMe ? (
                  <Link
                    href={`/task-manager/my-work/${r.id}`}
                    className="btn btn-sm btn-outline-primary"
                  >
                    Open
                  </Link>
                ) : (
                  <span className="text-muted small">View only</span>
                ),
            },
          ]}
        />
      </Card>
    </>
  );
}
