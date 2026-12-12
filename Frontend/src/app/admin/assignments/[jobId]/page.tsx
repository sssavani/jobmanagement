'use client';

import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import { Button, Card, Form } from 'react-bootstrap';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { BackButton } from '@/components/ui/BackButton';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { WorkTaskAttachments } from '@/components/ui/WorkTaskAttachments';
import { fetchJob } from '@/lib/api/jobs';
import { assignWorkTaskTaskManagers, fetchJobWorkTasks } from '@/lib/api/tasks';
import { fetchTaskManagers } from '@/lib/api/taskManagers';
import type { Job, JobWorkTask, TaskManager } from '@/types';
import { getApiErrorMessage } from '@/lib/errors';
import { formatCustomerLabel } from '@/lib/formatCustomer';

function getTaskAssigneeIds(task: JobWorkTask): number[] {
  if (task.assignedTaskManagerIds?.length) return task.assignedTaskManagerIds;
  if (task.assignedTaskManagers?.length) {
    return task.assignedTaskManagers.map((tm) => tm.id);
  }
  return task.assignedTaskManagerId ? [task.assignedTaskManagerId] : [];
}

function normalizeSlots(ids: number[]): number[] {
  const unique = [...new Set(ids.filter((id) => Number(id) > 0))];
  return unique.length ? unique : [0];
}

function sameIds(a: number[], b: number[]) {
  const left = [...new Set(a.filter((id) => id > 0))].sort((x, y) => x - y);
  const right = [...new Set(b.filter((id) => id > 0))].sort((x, y) => x - y);
  return left.length === right.length && left.every((id, i) => id === right[i]);
}

export default function JobAssignmentPage() {
  return (
    <Suspense fallback={<LoadingSpinner />}>
      <JobAssignmentContent />
    </Suspense>
  );
}

function JobAssignmentContent() {
  const params = useParams();
  const jobId = Number(params.jobId);
  const [job, setJob] = useState<Job | null>(null);
  const [tasks, setTasks] = useState<JobWorkTask[]>([]);
  const [taskManagers, setTaskManagers] = useState<TaskManager[]>([]);
  const [selection, setSelection] = useState<Record<number, number[]>>({});
  const [descriptions, setDescriptions] = useState<Record<number, string>>({});
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!jobId) return;
    setLoading(true);
    try {
      const [j, t, tm] = await Promise.all([
        fetchJob(jobId),
        fetchJobWorkTasks(jobId),
        fetchTaskManagers({ limit: 100, status: 'ACTIVE' }),
      ]);
      setJob(j);
      setTasks(t);
      setTaskManagers(tm.data);
      const next: Record<number, number[]> = {};
      const nextDesc: Record<number, string> = {};
      t.forEach((task) => {
        next[task.id] = normalizeSlots(getTaskAssigneeIds(task));
        nextDesc[task.id] = task.description ?? '';
      });
      setSelection(next);
      setDescriptions(nextDesc);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [jobId]);

  useEffect(() => {
    load();
  }, [load]);

  const dirtyTasks = useMemo(
    () =>
      tasks.filter((task) => {
        const selected = selection[task.id] ?? [];
        const descChanged =
          (descriptions[task.id] ?? '').trim() !==
          (task.description ?? '').trim();
        return !sameIds(selected, getTaskAssigneeIds(task)) || descChanged;
      }),
    [tasks, selection, descriptions],
  );

  const setSlot = (taskId: number, index: number, value: number) => {
    setSelection((prev) => {
      const current = [...(prev[taskId] ?? [0])];
      // Block picking a TM already used on this work type.
      if (value > 0 && current.some((id, i) => i !== index && id === value)) {
        toast.warning('This Task Manager is already selected for this work type');
        return prev;
      }
      current[index] = value;
      return { ...prev, [taskId]: current };
    });
  };

  const addSlot = (taskId: number) => {
    setSelection((prev) => {
      const current = [...(prev[taskId] ?? [0])];
      if (current.some((id) => !id)) {
        toast.info('Select a Task Manager in the empty row first');
        return prev;
      }
      const used = new Set(current.filter((id) => id > 0));
      if (used.size >= taskManagers.length) {
        toast.info('All Task Managers are already selected for this work type');
        return prev;
      }
      return { ...prev, [taskId]: [...current, 0] };
    });
  };

  const removeSlot = (taskId: number, index: number) => {
    setSelection((prev) => {
      const current = [...(prev[taskId] ?? [0])];
      if (current.length <= 1) {
        return { ...prev, [taskId]: [0] };
      }
      current.splice(index, 1);
      return { ...prev, [taskId]: current.length ? current : [0] };
    });
  };

  const saveAll = async () => {
    if (!dirtyTasks.length) {
      toast.info('No changes to save');
      return;
    }

    setSaving(true);
    try {
      await Promise.all(
        dirtyTasks.map((task) => {
          const ids = [
            ...new Set((selection[task.id] ?? []).filter((id) => id > 0)),
          ];
          return assignWorkTaskTaskManagers(
            task.id,
            ids,
            undefined,
            (descriptions[task.id] ?? '').trim(),
          );
        }),
      );
      toast.success(
        dirtyTasks.length === 1
          ? 'Assignment saved'
          : `${dirtyTasks.length} assignments saved`,
      );
      await load();
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  if (loading || !job) return <LoadingSpinner />;

  const assignedCount = tasks.filter(
    (t) => (selection[t.id] ?? []).some((id) => id > 0),
  ).length;

  return (
    <>
      <PageHeader
        title={`Assign — ${job.jobNumber}`}
        subtitle={`${job.title} · ${formatCustomerLabel(job.customer)}`}
        actions={<BackButton href="/admin/assignments" />}
      />

      <div className="text-muted small mb-3">
        {assignedCount} of {tasks.length} work type
        {tasks.length === 1 ? '' : 's'} assigned
        {dirtyTasks.length
          ? ` · ${dirtyTasks.length} unsaved change${dirtyTasks.length === 1 ? '' : 's'}`
          : ''}
      </div>

      {tasks.length === 0 ? (
        <Card className="border-0 shadow-sm">
          <Card.Body className="text-center text-muted py-5">
            No work types on this job.
          </Card.Body>
        </Card>
      ) : (
        <>
          <div className="row row-cols-1 row-cols-md-2 row-cols-lg-3 row-cols-xl-5 g-3">
            {tasks.map((task, index) => {
              const slots = selection[task.id] ?? [0];
              const savedIds = getTaskAssigneeIds(task);
              const selectedIds = slots.filter((id) => id > 0);
              const canAddMore =
                selectedIds.length < taskManagers.length &&
                !slots.some((id) => !id);

              return (
                <div className="col" key={task.id}>
                  <Card className="border-0 shadow-sm h-100">
                    <Card.Body className="d-flex flex-column gap-3">
                      <div>
                        <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                          <span className="text-muted small">#{index + 1}</span>
                          <StatusBadge status={task.status} />
                        </div>
                        <div className="fw-semibold">
                          {task.jobWorkType?.name ?? 'Work type'}
                        </div>
                        <div className="small text-muted">
                          Seq {task.sequence}
                          {task.jobWorkType?.code
                            ? ` · ${task.jobWorkType.code}`
                            : ''}
                          {savedIds.length
                            ? ` · ${savedIds.length} assigned`
                            : ' · Not assigned'}
                        </div>
                        {task.remarks?.trim() ? (
                          <div className="small mt-2">
                            <span className="text-muted">Remark:</span>{' '}
                            {task.remarks}
                          </div>
                        ) : null}
                      </div>

                      <div className="d-flex flex-column gap-3">
                        {slots.map((slotValue, slotIndex) => (
                          <div key={`${task.id}-${slotIndex}`}>
                            <div className="d-flex align-items-center justify-content-between gap-1">
                              <Form.Label className="mb-0 small">
                                Task Manager
                                {slots.length > 1 ? ` ${slotIndex + 1}` : ''}
                              </Form.Label>
                              <div className="d-flex gap-1">
                                {slotIndex === slots.length - 1 ? (
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="outline-primary"
                                    disabled={saving || !canAddMore}
                                    onClick={() => addSlot(task.id)}
                                    title="Add more"
                                  >
                                    <i className="bi bi-plus-lg" />
                                  </Button>
                                ) : null}
                                {slots.length > 1 ? (
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="outline-danger"
                                    disabled={saving}
                                    onClick={() =>
                                      removeSlot(task.id, slotIndex)
                                    }
                                    aria-label={`Remove Task Manager ${slotIndex + 1}`}
                                  >
                                    <i className="bi bi-trash" />
                                  </Button>
                                ) : null}
                              </div>
                            </div>
                            <Form.Select
                              className="mt-2 form-select-sm"
                              value={slotValue || 0}
                              disabled={saving}
                              onChange={(e) =>
                                setSlot(
                                  task.id,
                                  slotIndex,
                                  Number(e.target.value || 0),
                                )
                              }
                            >
                              <option value={0}>Select task manager</option>
                              {taskManagers.map((tm) => {
                                const takenElsewhere = slots.some(
                                  (id, i) =>
                                    i !== slotIndex && id === tm.id,
                                );
                                return (
                                  <option
                                    key={tm.id}
                                    value={tm.id}
                                    disabled={takenElsewhere}
                                  >
                                    {tm.name} ({tm.username})
                                  </option>
                                );
                              })}
                            </Form.Select>
                          </div>
                        ))}
                      </div>

                      <div>
                        <Form.Label className="mb-1 small">
                          Description
                        </Form.Label>
                        <Form.Control
                          as="textarea"
                          rows={2}
                          size="sm"
                          disabled={saving}
                          value={descriptions[task.id] ?? ''}
                          onChange={(e) =>
                            setDescriptions((prev) => ({
                              ...prev,
                              [task.id]: e.target.value,
                            }))
                          }
                          placeholder="Instructions for the task manager"
                        />
                      </div>

                      {task.jobWorkType?.attachmentEnabled ? (
                        <WorkTaskAttachments
                          jobId={jobId}
                          taskId={task.id}
                          canUpload
                          compact
                        />
                      ) : null}
                    </Card.Body>
                  </Card>
                </div>
              );
            })}
          </div>

          <div className="d-flex gap-2 mt-4">
            <Button
              variant="primary"
              disabled={saving || !dirtyTasks.length}
              onClick={saveAll}
            >
              {saving ? 'Saving…' : 'Save'}
            </Button>
            <BackButton href="/admin/assignments" />
          </div>
        </>
      )}
    </>
  );
}
