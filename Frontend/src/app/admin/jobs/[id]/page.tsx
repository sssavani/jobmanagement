'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Card, Form, Table } from 'react-bootstrap';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { JobProgressBar } from '@/components/ui/ProgressBar';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { fetchJob } from '@/lib/api/jobs';
import { fetchJobWorkTasks } from '@/lib/api/tasks';
import { uploadJobAttachment } from '@/lib/api/attachments';
import type { Job, JobWorkTask } from '@/types';
import { getApiErrorMessage } from '@/lib/errors';
import { formatCustomerLabel } from '@/lib/formatCustomer';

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
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [j, t] = await Promise.all([
        fetchJob(jobId),
        fetchJobWorkTasks(jobId),
      ]);
      setJob(j);
      setTasks(t);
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

  if (loading || !job) return <LoadingSpinner />;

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
        <ColCard title="Due date">{job.dueDate ?? '—'}</ColCard>
      </div>

      <Card className="border-0 shadow-sm mb-4">
        <Card.Header className="bg-white fw-semibold">Work tasks</Card.Header>
        <Table responsive className="mb-0 align-middle">
          <thead className="table-light">
            <tr>
              <th>Step</th>
              <th>Work type</th>
              <th>Status</th>
              <th>Assigned to</th>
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
                <td>{t.assignedEmployee?.name ?? 'Unassigned'}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Card>

      <Card className="border-0 shadow-sm">
        <Card.Header className="bg-white fw-semibold">Attachments</Card.Header>
        <Card.Body>
          <Form.Control
            type="file"
            disabled={uploading}
            onChange={(e) => onFile(e.target.files?.[0])}
          />
          {job.attachmentSummary?.attachments?.length ? (
            <ul className="small mt-3 mb-0">
              {job.attachmentSummary.attachments.map((a) => (
                <li key={a.id}>{a.fileName}</li>
              ))}
            </ul>
          ) : (
            <p className="text-muted small mb-0 mt-2">No attachments yet.</p>
          )}
        </Card.Body>
      </Card>
    </>
  );
}

function ColCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="col-md-4">
      <Card className="border-0 shadow-sm h-100">
        <Card.Body>
          <div className="text-muted small text-uppercase">{title}</div>
          <div className="mt-1">{children}</div>
        </Card.Body>
      </Card>
    </div>
  );
}
