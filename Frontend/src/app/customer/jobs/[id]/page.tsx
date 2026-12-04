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
import type { Job } from '@/types';
import { getApiErrorMessage } from '@/lib/errors';

export default function CustomerJobDetailPage() {
  return (
    <Suspense fallback={<LoadingSpinner />}>
      <CustomerJobDetailContent />
    </Suspense>
  );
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
        <Col md={4}>
          <Card className="border-0 shadow-sm h-100">
            <Card.Body>
              <div className="text-muted small mb-1">Progress</div>
              <JobProgressBar value={job.progress ?? 0} />
            </Card.Body>
          </Card>
        </Col>
        <Col md={4}>
          <Card className="border-0 shadow-sm h-100">
            <Card.Body>
              <div className="text-muted small mb-1">Priority</div>
              <StatusBadge status={job.priority} />
            </Card.Body>
          </Card>
        </Col>
        <Col md={4}>
          <Card className="border-0 shadow-sm h-100">
            <Card.Body>
              <div className="text-muted small mb-1">Due date</div>
              <div className="fw-semibold">{job.dueDate ?? '—'}</div>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {(job.description || job.specifications) && (
        <Card className="border-0 shadow-sm mb-4">
          <Card.Body>
            {job.description ? (
              <div className="mb-2">
                <div className="text-muted small">Description</div>
                <div>{job.description}</div>
              </div>
            ) : null}
            {job.specifications ? (
              <div>
                <div className="text-muted small">Specifications</div>
                <div>{job.specifications}</div>
              </div>
            ) : null}
          </Card.Body>
        </Card>
      )}

      <Card className="border-0 shadow-sm">
        <Card.Header className="bg-white fw-semibold">Work status</Card.Header>
        <Table responsive className="mb-0 align-middle">
          <thead className="table-light">
            <tr>
              <th>Step</th>
              <th>Work type</th>
              <th>Status</th>
              <th>Assigned to</th>
              <th>Completed</th>
            </tr>
          </thead>
          <tbody>
            {tasks.length === 0 ? (
              <tr>
                <td colSpan={5} className="text-center text-muted py-4">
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
                  <td>{t.assignedEmployee?.name ?? 'Unassigned'}</td>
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
