'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Card, Col, Row, Table } from 'react-bootstrap';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { JobProgressBar } from '@/components/ui/ProgressBar';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { fetchCustomerJob } from '@/lib/api/customerPortal';
import type { Job, JobWorkTask } from '@/types';
import { getApiErrorMessage } from '@/lib/errors';
import { format } from 'date-fns';

export default function CustomerJobDetailPage() {
  return (
    <Suspense fallback={<LoadingSpinner />}>
      <CustomerJobDetailContent />
    </Suspense>
  );
}

function formatAssignedTo(task: JobWorkTask): string {
  if (task.assignedTaskManagers?.length) {
    return task.assignedTaskManagers.map((tm) => tm.name).join(', ');
  }
  if (task.assignees?.length) {
    return task.assignees
      .map(
        (a) =>
          a.taskManager?.name ??
          (a.taskManagerId != null ? `Task manager #${a.taskManagerId}` : null),
      )
      .filter(Boolean)
      .join(', ');
  }
  if (task.assignedTaskManager?.name) return task.assignedTaskManager.name;
  return 'Unassigned';
}

function CustomerJobDetailContent() {
  const params = useParams();
  const jobId = Number(params.id);
  const [job, setJob] = useState<Job | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setJob(await fetchCustomerJob(jobId));
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [jobId]);

  useEffect(() => {
    if (jobId) load();
  }, [jobId, load]);

  if (loading || !job) return <LoadingSpinner />;

  const tasks = job.workTasks ?? [];

  return (
    <>
      <PageHeader
        title={`${job.jobNumber} — ${job.title}`}
        subtitle="Job work status"
        actions={
          <div className="d-flex gap-2 align-items-center flex-wrap">
            <StatusBadge status={job.status} />
            <Link href="/customer/jobs" className="btn btn-sm btn-outline-secondary">
              Back to jobs
            </Link>
          </div>
        }
      />

      <Row className="g-3 mb-4">
        <Col md={4} lg>
          <Card className="border-0 shadow-sm h-100">
            <Card.Body>
              <div className="text-muted small mb-1">Progress</div>
              <JobProgressBar value={job.progress ?? 0} />
            </Card.Body>
          </Card>
        </Col>
        <Col md={4} lg>
          <Card className="border-0 shadow-sm h-100">
            <Card.Body>
              <div className="text-muted small mb-1">Priority</div>
              <StatusBadge status={job.priority} />
            </Card.Body>
          </Card>
        </Col>
        <Col md={4} lg>
          <Card className="border-0 shadow-sm h-100">
            <Card.Body>
              <div className="text-muted small mb-1">Created</div>
              <div className="fw-semibold">
                {job.createdAt
                  ? format(new Date(job.createdAt), 'dd MMM yyyy HH:mm')
                  : '—'}
              </div>
            </Card.Body>
          </Card>
        </Col>
        <Col md={4} lg>
          <Card className="border-0 shadow-sm h-100">
            <Card.Body>
              <div className="text-muted small mb-1">Due date</div>
              <div className="fw-semibold">
                {job.dueDate
                  ? format(new Date(job.dueDate), 'dd MMM yyyy')
                  : '—'}
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {job.description ? (
        <Card className="border-0 shadow-sm mb-4">
          <Card.Body>
            <div className="text-muted small">Description</div>
            <div>{job.description}</div>
          </Card.Body>
        </Card>
      ) : null}

      <Card className="border-0 shadow-sm">
        <Card.Header className="bg-white fw-semibold">Work status</Card.Header>
        <Table responsive className="mb-0 align-middle">
          <thead className="table-light">
            <tr>
              <th>Step</th>
              <th>Work type</th>
              <th>Status</th>
              <th>Assigned to</th>
              <th>Remark</th>
              <th>Rework remark</th>
              <th>Completed</th>
            </tr>
          </thead>
          <tbody>
            {tasks.length === 0 ? (
              <tr>
                <td colSpan={7} className="text-center text-muted py-4">
                  No work types on this job yet
                </td>
              </tr>
            ) : (
              tasks.map((t) => (
                <tr key={t.id}>
                  <td>{t.sequence}</td>
                  <td>{t.jobWorkType?.name ?? '—'}</td>
                  <td>
                    <StatusBadge status={t.status} />
                  </td>
                  <td>{formatAssignedTo(t)}</td>
                  <td className="small">
                    {t.remarks?.trim() ? t.remarks : '—'}
                  </td>
                  <td className="small">
                    {t.reworkRemarks?.trim() ? t.reworkRemarks : '—'}
                  </td>
                  <td>
                    {t.completedAt
                      ? new Date(t.completedAt).toLocaleString()
                      : '—'}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </Table>
      </Card>
    </>
  );
}
