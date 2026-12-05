'use client';

import { Suspense, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Button, Card, Form, Modal } from 'react-bootstrap';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { fetchMyWorkItem, updateMyWorkStatus } from '@/lib/api/employeeWork';
import type { JobWorkTask } from '@/types';
import { JobWorkTaskStatus } from '@/types';
import { getApiErrorMessage } from '@/lib/errors';
import { formatCustomerLabel } from '@/lib/formatCustomer';
import { toast } from 'react-toastify';

export default function MyWorkDetailPage() {
  return (
    <Suspense fallback={<LoadingSpinner />}>
      <MyWorkDetailContent />
    </Suspense>
  );
}

function MyWorkDetailContent() {
  const params = useParams();
  const router = useRouter();
  const taskId = Number(params.id);
  const [task, setTask] = useState<JobWorkTask | null>(null);
  const [loading, setLoading] = useState(true);
  const [holdOpen, setHoldOpen] = useState(false);
  const [completeOpen, setCompleteOpen] = useState(false);
  const [remarks, setRemarks] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      setTask(await fetchMyWorkItem(taskId));
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (taskId) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [taskId]);

  const changeStatus = async (status: JobWorkTaskStatus, note?: string) => {
    try {
      await updateMyWorkStatus(taskId, status, note);
      toast.success('Status updated');
      setHoldOpen(false);
      setCompleteOpen(false);
      setRemarks('');
      load();
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    }
  };

  if (loading || !task) return <LoadingSpinner />;

  const canStart = task.status === JobWorkTaskStatus.PENDING;
  const canHold = task.status === JobWorkTaskStatus.IN_PROGRESS;
  const canResume = task.status === JobWorkTaskStatus.ON_HOLD;
  const canComplete = task.status === JobWorkTaskStatus.IN_PROGRESS;

  return (
    <>
      <PageHeader
        title={task.jobWorkType?.name ?? 'Work task'}
        subtitle={`Job ${task.job?.jobNumber} · ${formatCustomerLabel(task.job?.customer, '')}`}
        actions={<StatusBadge status={task.myStatus ?? task.status} />}
      />
      <Card className="border-0 shadow-sm mb-3">
        <Card.Body>
          <p className="mb-1">
            <strong>Job title:</strong> {task.job?.title}
          </p>
          {task.job?.description ? (
            <p className="text-muted small mb-2">{task.job.description}</p>
          ) : null}
          {task.assignees && task.assignees.length > 1 ? (
            <div className="mt-2">
              <div className="small text-muted mb-2">Team on this work type</div>
              <div className="d-flex flex-column gap-2">
                {task.assignees.map((a) => (
                  <div
                    key={`${a.assignmentId}-${a.employeeId}`}
                    className="border rounded px-2 py-1"
                  >
                    <div className="fw-semibold small">
                      {a.employee?.name ?? `Employee #${a.employeeId}`}
                      {a.employee?.employeeCode
                        ? ` (${a.employee.employeeCode})`
                        : ''}
                    </div>
                    <div className="d-flex align-items-center gap-2 mt-1">
                      <span className="text-muted" style={{ fontSize: '0.7rem' }}>
                        Work status:
                      </span>
                      <StatusBadge status={a.status} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </Card.Body>
      </Card>
      <div className="d-flex flex-wrap gap-2">
        {canStart ? (
          <Button className="btn-accent" onClick={() => changeStatus(JobWorkTaskStatus.IN_PROGRESS)}>
            Start work
          </Button>
        ) : null}
        {canHold ? (
          <Button variant="warning" onClick={() => setHoldOpen(true)}>
            Put on hold
          </Button>
        ) : null}
        {canResume ? (
          <Button onClick={() => changeStatus(JobWorkTaskStatus.IN_PROGRESS)}>Resume</Button>
        ) : null}
        {canComplete ? (
          <Button variant="success" onClick={() => setCompleteOpen(true)}>
            Complete
          </Button>
        ) : null}
        <Button variant="outline-secondary" onClick={() => router.back()}>
          Back
        </Button>
      </div>

      <Modal show={holdOpen} onHide={() => setHoldOpen(false)}>
        <Modal.Header closeButton>
          <Modal.Title>Hold reason</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form.Control
            as="textarea"
            rows={3}
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            placeholder="Required when putting on hold"
          />
        </Modal.Body>
        <Modal.Footer>
          <Button variant="outline-secondary" onClick={() => setHoldOpen(false)}>
            Cancel
          </Button>
          <Button onClick={() => changeStatus(JobWorkTaskStatus.ON_HOLD, remarks)}>
            Confirm hold
          </Button>
        </Modal.Footer>
      </Modal>

      <Modal show={completeOpen} onHide={() => setCompleteOpen(false)}>
        <Modal.Header closeButton>
          <Modal.Title>Completion remarks</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form.Control
            as="textarea"
            rows={3}
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            placeholder="Optional notes"
          />
        </Modal.Body>
        <Modal.Footer>
          <Button variant="outline-secondary" onClick={() => setCompleteOpen(false)}>
            Cancel
          </Button>
          <Button variant="success" onClick={() => changeStatus(JobWorkTaskStatus.COMPLETED, remarks)}>
            Mark complete
          </Button>
        </Modal.Footer>
      </Modal>
    </>
  );
}