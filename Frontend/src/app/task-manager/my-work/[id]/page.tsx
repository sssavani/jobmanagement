'use client';

import { Suspense, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Button, Card, Form, Modal } from 'react-bootstrap';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { WorkTaskAttachments } from '@/components/ui/WorkTaskAttachments';
import { useAuth } from '@/contexts/AuthContext';
import {
  fetchTaskManagerMyWorkItem,
  updateTaskManagerMyWorkRemarks,
  updateTaskManagerMyWorkStatus,
} from '@/lib/api/taskManagerWork';
import type { JobWorkTask } from '@/types';
import { JobWorkTaskStatus } from '@/types';
import { getApiErrorMessage } from '@/lib/errors';
import { formatCustomerLabel } from '@/lib/formatCustomer';
import { toast } from 'react-toastify';

export default function TaskManagerMyWorkDetailPage() {
  return (
    <Suspense fallback={<LoadingSpinner />}>
      <TaskManagerMyWorkDetailContent />
    </Suspense>
  );
}

function TaskManagerMyWorkDetailContent() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const taskId = Number(params.id);
  const [task, setTask] = useState<JobWorkTask | null>(null);
  const [loading, setLoading] = useState(true);
  const [holdOpen, setHoldOpen] = useState(false);
  const [completeOpen, setCompleteOpen] = useState(false);
  const [reworkOpen, setReworkOpen] = useState(false);
  const [remarkOpen, setRemarkOpen] = useState(false);
  const [remarks, setRemarks] = useState('');
  const [savingRemark, setSavingRemark] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      setTask(await fetchTaskManagerMyWorkItem(taskId));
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
      await updateTaskManagerMyWorkStatus(taskId, status, note);
      toast.success('Status updated');
      setHoldOpen(false);
      setCompleteOpen(false);
      setReworkOpen(false);
      setRemarks('');
      load();
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    }
  };

  const saveRemark = async () => {
    const note = remarks.trim();
    if (!note) {
      toast.error('Remark is required');
      return;
    }
    setSavingRemark(true);
    try {
      await updateTaskManagerMyWorkRemarks(taskId, note);
      toast.success('Remark saved');
      setRemarkOpen(false);
      setRemarks('');
      await load();
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    } finally {
      setSavingRemark(false);
    }
  };

  if (loading || !task) return <LoadingSpinner />;

  const myStatus = task.myStatus ?? JobWorkTaskStatus.PENDING;
  const canStart = myStatus === JobWorkTaskStatus.PENDING;
  const canRestart = myStatus === JobWorkTaskStatus.COMPLETED;
  const canHold = myStatus === JobWorkTaskStatus.IN_PROGRESS;
  const canResume = myStatus === JobWorkTaskStatus.ON_HOLD;
  const canComplete = myStatus === JobWorkTaskStatus.IN_PROGRESS;
  const myUserId = Number(user?.id);
  const otherAssignees = (task.assignees ?? []).filter(
    (a) => Number(a.taskManagerId) !== myUserId,
  );

  return (
    <>
      <PageHeader
        title={task.jobWorkType?.name ?? 'Work task'}
        subtitle={`Job ${task.job?.jobNumber} · ${formatCustomerLabel(task.job?.customer, '')}`}
        actions={
          <div className="d-flex align-items-center gap-2">
            <span className="small text-muted">My status</span>
            <StatusBadge status={myStatus} />
          </div>
        }
      />
      <Card className="border-0 shadow-sm mb-3">
        <Card.Body>
          <p className="mb-1">
            <strong>Job title:</strong> {task.job?.title}
          </p>
          <p className="mb-1">
            <strong>Work type:</strong> {task.jobWorkType?.name ?? '—'}
          </p>
          <p className="mb-1">
            <strong>Job remarks:</strong>{' '}
            {task.job?.description?.trim() ? task.job.description : '—'}
          </p>
          <p className="mb-1">
            <strong>Work type remark:</strong>{' '}
            {task.remarks?.trim() ? task.remarks : '—'}
          </p>
          <p className="mb-1 d-flex align-items-center gap-2 flex-wrap">
            <strong>My work status:</strong>
            <StatusBadge status={myStatus} />
          </p>
          {task.reworkRemarks?.trim() ? (
            <p className="mb-1">
              <strong>Rework remark:</strong> {task.reworkRemarks}
            </p>
          ) : null}
          {otherAssignees.length > 0 ? (
            <div className="mt-3">
              <div className="small text-muted mb-2">
                Other Task Managers on this work type (view only)
              </div>
              <div className="d-flex flex-column gap-2">
                {otherAssignees.map((a) => {
                  const tmId = a.taskManagerId;
                  const name =
                    a.taskManager?.name ??
                    (tmId != null
                      ? `Task manager #${tmId}`
                      : a.employee?.name ?? '—');
                  return (
                    <div
                      key={`${a.assignmentId}-${tmId ?? a.employeeId}`}
                      className="border rounded px-2 py-1"
                    >
                      <div className="fw-semibold small">{name}</div>
                      <div className="d-flex align-items-center gap-2 mt-1">
                        <span
                          className="text-muted"
                          style={{ fontSize: '0.7rem' }}
                        >
                          Their status:
                        </span>
                        <StatusBadge status={a.status} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}
        </Card.Body>
      </Card>
      <div className="d-flex flex-wrap gap-2">
        {canStart ? (
          <Button
            className="btn-accent"
            onClick={() => changeStatus(JobWorkTaskStatus.IN_PROGRESS)}
          >
            Start work
          </Button>
        ) : null}
        {canRestart ? (
          <Button className="btn-accent" onClick={() => setReworkOpen(true)}>
            Rework
          </Button>
        ) : null}
        {canHold ? (
          <Button variant="warning" onClick={() => setHoldOpen(true)}>
            Put on hold
          </Button>
        ) : null}
        {canResume ? (
          <Button onClick={() => changeStatus(JobWorkTaskStatus.IN_PROGRESS)}>
            Resume
          </Button>
        ) : null}
        {canComplete ? (
          <Button variant="success" onClick={() => setCompleteOpen(true)}>
            Complete
          </Button>
        ) : null}
        <Button
          variant="outline-primary"
          onClick={() => {
            setRemarks(task.remarks?.trim() ?? '');
            setRemarkOpen(true);
          }}
        >
          Remark
        </Button>
        <Button
          variant="outline-secondary"
          onClick={() =>
            router.push(
              task.jobId
                ? `/task-manager/my-work/jobs/${task.jobId}`
                : '/task-manager/my-work',
            )
          }
        >
          Back to work types
        </Button>
      </div>

      {task.jobWorkType?.attachmentEnabled && task.jobId ? (
        <Card className="border-0 shadow-sm mt-3">
          <Card.Body>
            <WorkTaskAttachments
              jobId={task.jobId}
              taskId={task.id}
              canUpload
            />
          </Card.Body>
        </Card>
      ) : null}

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

      <Modal
        show={completeOpen}
        onHide={() => {
          setCompleteOpen(false);
          setRemarks('');
        }}
      >
        <Modal.Header closeButton>
          <Modal.Title>Completion remark</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form.Label>
            Remark <span className="text-danger">*</span>
          </Form.Label>
          <Form.Control
            as="textarea"
            rows={3}
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            placeholder="Required — add a remark before completing"
          />
        </Modal.Body>
        <Modal.Footer>
          <Button
            variant="outline-secondary"
            onClick={() => {
              setCompleteOpen(false);
              setRemarks('');
            }}
          >
            Cancel
          </Button>
          <Button
            variant="success"
            disabled={!remarks.trim()}
            onClick={() =>
              changeStatus(JobWorkTaskStatus.COMPLETED, remarks.trim())
            }
          >
            Mark complete
          </Button>
        </Modal.Footer>
      </Modal>

      <Modal
        show={reworkOpen}
        onHide={() => {
          setReworkOpen(false);
          setRemarks('');
        }}
      >
        <Modal.Header closeButton>
          <Modal.Title>Rework remark</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form.Label>
            Remark <span className="text-danger">*</span>
          </Form.Label>
          <Form.Control
            as="textarea"
            rows={3}
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            placeholder="Required — why is this work type being reworked?"
          />
        </Modal.Body>
        <Modal.Footer>
          <Button
            variant="outline-secondary"
            onClick={() => {
              setReworkOpen(false);
              setRemarks('');
            }}
          >
            Cancel
          </Button>
          <Button
            className="btn-accent"
            disabled={!remarks.trim()}
            onClick={() =>
              changeStatus(JobWorkTaskStatus.IN_PROGRESS, remarks.trim())
            }
          >
            Start rework
          </Button>
        </Modal.Footer>
      </Modal>

      <Modal
        show={remarkOpen}
        onHide={() => {
          setRemarkOpen(false);
          setRemarks('');
        }}
      >
        <Modal.Header closeButton>
          <Modal.Title>Work type remark</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form.Label>
            Remark <span className="text-danger">*</span>
          </Form.Label>
          <Form.Control
            as="textarea"
            rows={3}
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            placeholder="Enter remark for this work type"
          />
        </Modal.Body>
        <Modal.Footer>
          <Button
            variant="outline-secondary"
            disabled={savingRemark}
            onClick={() => {
              setRemarkOpen(false);
              setRemarks('');
            }}
          >
            Cancel
          </Button>
          <Button
            variant="primary"
            disabled={savingRemark || !remarks.trim()}
            onClick={saveRemark}
          >
            {savingRemark ? 'Saving…' : 'Save remark'}
          </Button>
        </Modal.Footer>
      </Modal>
    </>
  );
}