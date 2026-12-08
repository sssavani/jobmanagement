'use client';

import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import { Button, Card } from 'react-bootstrap';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { BackButton } from '@/components/ui/BackButton';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { SearchableMultiSelect } from '@/components/forms/SearchableMultiSelect';
import { fetchJob } from '@/lib/api/jobs';
import { assignWorkTaskEmployees, fetchJobWorkTasks } from '@/lib/api/tasks';
import { fetchEmployees } from '@/lib/api/employees';
import type { Employee, Job, JobWorkTask } from '@/types';
import { getApiErrorMessage } from '@/lib/errors';
import { formatCustomerLabel } from '@/lib/formatCustomer';

function getTaskAssigneeIds(task: JobWorkTask): number[] {
  if (task.assignedEmployeeIds?.length) return task.assignedEmployeeIds;
  if (task.assignedEmployees?.length) {
    return task.assignedEmployees.map((e) => e.id);
  }
  return task.assignedEmployeeId ? [task.assignedEmployeeId] : [];
}

function sameIds(a: number[], b: number[]) {
  return a.length === b.length && a.every((id) => b.includes(id));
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
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [selection, setSelection] = useState<Record<number, number[]>>({});
  const [savingId, setSavingId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  const employeeOptions = useMemo(
    () =>
      employees.map((emp) => ({
        value: emp.id,
        label: `${emp.name} (${emp.employeeCode})`,
        searchText: `${emp.name} ${emp.employeeCode} ${emp.username} ${emp.department ?? ''}`,
      })),
    [employees],
  );

  const load = useCallback(async () => {
    if (!jobId) return;
    setLoading(true);
    try {
      const [j, t, e] = await Promise.all([
        fetchJob(jobId),
        fetchJobWorkTasks(jobId),
        fetchEmployees({ limit: 100, status: 'ACTIVE' }),
      ]);
      setJob(j);
      setTasks(t);
      setEmployees(e.data);
      const next: Record<number, number[]> = {};
      t.forEach((task) => {
        next[task.id] = getTaskAssigneeIds(task);
      });
      setSelection(next);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [jobId]);

  useEffect(() => {
    load();
  }, [load]);

  const submitAssign = async (task: JobWorkTask) => {
    const employeeIds = selection[task.id] ?? [];
    const currentIds = getTaskAssigneeIds(task);
    if (sameIds(employeeIds, currentIds)) {
      toast.info('No changes to save for this work type');
      return;
    }

    setSavingId(task.id);
    try {
      await assignWorkTaskEmployees(task.id, employeeIds);
      toast.success(
        employeeIds.length
          ? `${task.jobWorkType?.name ?? 'Work type'} assigned to ${employeeIds.length} employee(s)`
          : `${task.jobWorkType?.name ?? 'Work type'} unassigned`,
      );
      await load();
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    } finally {
      setSavingId(null);
    }
  };

  if (loading || !job) return <LoadingSpinner />;

  const assignedCount = tasks.filter(
    (t) => getTaskAssigneeIds(t).length > 0,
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
      </div>

      {tasks.length === 0 ? (
        <Card className="border-0 shadow-sm">
          <Card.Body className="text-center text-muted py-5">
            No work types on this job.
          </Card.Body>
        </Card>
      ) : (
        <div className="row g-3">
          {tasks.map((task, index) => {
            const selected = selection[task.id] ?? [];
            const savedIds = getTaskAssigneeIds(task);
            const dirty = !sameIds(selected, savedIds);
            return (
              <div key={task.id} className="col-12">
                <Card className="border-0 shadow-sm">
                  <Card.Body>
                    <div className="row g-3 align-items-center">
                      <div className="col-md-4">
                        <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                          <span className="text-muted small">
                            #{index + 1}
                          </span>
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
                      </div>
                      <div className="col-md-6">
                        <label className="form-label">Employees</label>
                        <SearchableMultiSelect
                          options={employeeOptions}
                          value={selected}
                          onChange={(next) =>
                            setSelection((prev) => ({
                              ...prev,
                              [task.id]: next,
                            }))
                          }
                          placeholder="Select employees"
                          searchPlaceholder="Search employees…"
                          emptyMessage="No employees match your search"
                          disabled={savingId === task.id}
                        />
                      </div>
                      <div className="col-md-2 d-flex align-items-center">
                        <Button
                          className="w-100"
                          variant={dirty ? 'primary' : 'outline-primary'}
                          disabled={savingId === task.id || !dirty}
                          onClick={() => submitAssign(task)}
                        >
                          {savingId === task.id ? 'Saving…' : 'Save'}
                        </Button>
                      </div>
                    </div>
                  </Card.Body>
                </Card>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
