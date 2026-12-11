'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Button, Card, Form, Table } from 'react-bootstrap';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { AssigneeStatusList } from '@/components/ui/AssigneeStatusList';
import { JobProgressBar } from '@/components/ui/ProgressBar';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { fetchJob } from '@/lib/api/jobs';
import { fetchJobWorkTasks } from '@/lib/api/tasks';
import {
  downloadJobAttachment,
  uploadJobAttachment,
} from '@/lib/api/attachments';
import { deleteStockMovement, fetchJobStock } from '@/lib/api/stock';
import type { Job, JobAttachment, JobStock, JobWorkTask, StockMovement } from '@/types';
import { getApiErrorMessage } from '@/lib/errors';
import { formatCustomerLabel } from '@/lib/formatCustomer';
import { format } from 'date-fns';

export default function JobDetailPage() {
  return (
    <Suspense fallback={<LoadingSpinner />}>
      <JobDetailContent />
    </Suspense>
  );
}

function JobDetailContent() {
  const params = useParams();
  const jobId = Number(params.id);
  const [job, setJob] = useState<Job | null>(null);
  const [tasks, setTasks] = useState<JobWorkTask[]>([]);
  const [stock, setStock] = useState<JobStock | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [downloadingId, setDownloadingId] = useState<number | null>(null);
  const [downloadingAll, setDownloadingAll] = useState(false);
  const [deleting, setDeleting] = useState<StockMovement | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [j, t, s] = await Promise.all([
        fetchJob(jobId),
        fetchJobWorkTasks(jobId),
        fetchJobStock(jobId),
      ]);
      setJob(j);
      setTasks(t);
      setStock(s);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [jobId]);

  useEffect(() => {
    if (jobId) load();
  }, [jobId, load]);

  const onFile = async (file?: File | null) => {
    if (!file) return;
    setUploading(true);
    try {
      await uploadJobAttachment(jobId, file);
      toast.success('Attachment uploaded');
      load();
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    } finally {
      setUploading(false);
    }
  };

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

  const onDownloadAll = async (attachments: JobAttachment[]) => {
    if (!attachments.length) return;
    setDownloadingAll(true);
    try {
      for (const attachment of attachments) {
        await downloadJobAttachment(jobId, attachment.id, attachment.fileName);
      }
      toast.success(
        attachments.length === 1
          ? 'Attachment downloaded'
          : `${attachments.length} attachments downloaded`,
      );
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    } finally {
      setDownloadingAll(false);
    }
  };

  const confirmDeleteMovement = async () => {
    if (!deleting) return;
    setDeletingBusy(true);
    try {
      await deleteStockMovement(deleting.id);
      toast.success('Stock movement deleted');
      setDeleting(null);
      await load();
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    } finally {
      setDeletingBusy(false);
    }
  };

  if (loading || !job) return <LoadingSpinner />;

  const uses = stock?.uses ?? [];
  const wastage = stock?.wastage ?? [];

  return (
    <>
      <PageHeader
        title={`${job.jobNumber} — ${job.title}`}
        subtitle={formatCustomerLabel(job.customer, '')}
        actions={
          <div className="d-flex gap-2 align-items-center flex-wrap">
            <StatusBadge status={job.status} />
            <Link
              href={`/admin/assignments/${job.id}`}
              className="btn btn-sm btn-outline-primary"
            >
              Manage assignments
            </Link>
          </div>
        }
      />
      <div className="row g-3 mb-4">
        <ColCard title="Progress">
          <JobProgressBar value={job.progress ?? 0} />
        </ColCard>
        <ColCard title="Priority">
          <StatusBadge status={job.priority} />
        </ColCard>
        <ColCard title="Created">
          {job.createdAt
            ? format(new Date(job.createdAt), 'dd MMM yyyy HH:mm')
            : '—'}
        </ColCard>
        <ColCard title="Start date">
          {job.startDate
            ? format(new Date(job.startDate), 'dd MMM yyyy')
            : '—'}
        </ColCard>
        <ColCard title="Due date">
          {job.dueDate ? format(new Date(job.dueDate), 'dd MMM yyyy') : '—'}
        </ColCard>
      </div>

      <Card className="border-0 shadow-sm mb-4">
        <Card.Header className="bg-white fw-semibold">Work tasks</Card.Header>
        <Table responsive className="mb-0 align-middle">
          <thead className="table-light">
            <tr>
              <th>Step</th>
              <th>Work type</th>
              <th>Overall status</th>
              <th>Employee work status</th>
              <th>Remark</th>
              <th>Rework remark</th>
            </tr>
          </thead>
          <tbody>
            {tasks.map((t) => (
              <tr key={t.id}>
                <td>{t.sequence}</td>
                <td>{t.jobWorkType?.name}</td>
                <td>
                  <StatusBadge status={t.status} />
                </td>
                <td>
                  <AssigneeStatusList task={t} />
                </td>
                <td className="small">
                  {t.remarks?.trim() ? t.remarks : '—'}
                </td>
                <td className="small">
                  {t.reworkRemarks?.trim() ? t.reworkRemarks : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Card>

      <Card className="border-0 shadow-sm mb-4">
        <Card.Header className="bg-white d-flex justify-content-between align-items-center">
          <span className="fw-semibold">Stock used</span>
          <Link
            href={`/admin/stock/use/new?jobId=${job.id}`}
            className="btn btn-sm btn-outline-primary"
          >
            Add use
          </Link>
        </Card.Header>
        {uses.length ? (
          <Table responsive className="mb-0 align-middle">
            <thead className="table-light">
              <tr>
                <th>Date</th>
                <th>Item</th>
                <th>Quantity</th>
                <th>Remarks</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {uses.map((m) => (
                <tr key={m.id}>
                  <td>
                    {m.movedAt
                      ? format(new Date(m.movedAt), 'dd MMM yyyy')
                      : '—'}
                  </td>
                  <td>{m.stockItem?.name ?? m.stockItemId}</td>
                  <td>
                    {Number(m.quantity)} {m.stockItem?.unit ?? ''}
                  </td>
                  <td>{m.remarks || '—'}</td>
                  <td>
                    <Button
                      size="sm"
                      variant="outline-danger"
                      onClick={() => setDeleting(m)}
                    >
                      Delete
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        ) : (
          <Card.Body>
            <p className="text-muted small mb-0">No stock used on this job yet.</p>
          </Card.Body>
        )}
      </Card>

      <Card className="border-0 shadow-sm mb-4">
        <Card.Header className="bg-white d-flex justify-content-between align-items-center">
          <span className="fw-semibold">Wastage</span>
          <Link
            href={`/admin/stock/wastage/new?jobId=${job.id}`}
            className="btn btn-sm btn-outline-primary"
          >
            Add wastage
          </Link>
        </Card.Header>
        {wastage.length ? (
          <Table responsive className="mb-0 align-middle">
            <thead className="table-light">
              <tr>
                <th>Date</th>
                <th>Item</th>
                <th>Quantity</th>
                <th>Remarks</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {wastage.map((m) => (
                <tr key={m.id}>
                  <td>
                    {m.movedAt
                      ? format(new Date(m.movedAt), 'dd MMM yyyy')
                      : '—'}
                  </td>
                  <td>{m.stockItem?.name ?? m.stockItemId}</td>
                  <td>
                    {Number(m.quantity)} {m.stockItem?.unit ?? ''}
                  </td>
                  <td>{m.remarks || '—'}</td>
                  <td>
                    <Button
                      size="sm"
                      variant="outline-danger"
                      onClick={() => setDeleting(m)}
                    >
                      Delete
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        ) : (
          <Card.Body>
            <p className="text-muted small mb-0">No wastage recorded for this job.</p>
          </Card.Body>
        )}
      </Card>

      <Card className="border-0 shadow-sm">
        <Card.Header className="bg-white fw-semibold d-flex justify-content-between align-items-center">
          <span>
            Attachments
            {job.attachmentSummary?.count
              ? ` (${job.attachmentSummary.count})`
              : ''}
          </span>
          {job.attachmentSummary?.attachments?.length ? (
            <Button
              size="sm"
              variant="outline-primary"
              disabled={downloadingAll || downloadingId !== null}
              onClick={() =>
                onDownloadAll(job.attachmentSummary?.attachments ?? [])
              }
            >
              <i className="bi bi-download me-1" />
              {downloadingAll ? 'Downloading…' : 'Download all'}
            </Button>
          ) : null}
        </Card.Header>
        <Card.Body>
          <Form.Control
            type="file"
            disabled={uploading}
            onChange={(e) => onFile(e.target.files?.[0])}
          />
          {job.attachmentSummary?.attachments?.length ? (
            <div className="mt-3 d-flex flex-column gap-2">
              {job.attachmentSummary.attachments.map((a) => (
                <div
                  key={a.id}
                  className="d-flex justify-content-between align-items-center gap-2 border rounded px-3 py-2"
                >
                  <div className="small text-break">{a.fileName}</div>
                  <Button
                    size="sm"
                    variant="outline-secondary"
                    disabled={downloadingAll || downloadingId === a.id}
                    onClick={() => onDownload(a)}
                  >
                    <i className="bi bi-download me-1" />
                    {downloadingId === a.id ? 'Downloading…' : 'Download'}
                  </Button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-muted small mb-0 mt-2">No attachments yet.</p>
          )}
        </Card.Body>
      </Card>

      <ConfirmModal
        show={!!deleting}
        title="Delete stock movement"
        message="Delete this stock movement? On-hand quantity will be adjusted."
        confirmLabel="Delete"
        loading={deletingBusy}
        onConfirm={confirmDeleteMovement}
        onHide={() => setDeleting(null)}
      />
    </>
  );
}

function ColCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="col-md-4 col-lg">
      <Card className="border-0 shadow-sm h-100">
        <Card.Body>
          <div className="text-muted small text-uppercase">{title}</div>
          <div className="mt-1">{children}</div>
        </Card.Body>
      </Card>
    </div>
  );
}
