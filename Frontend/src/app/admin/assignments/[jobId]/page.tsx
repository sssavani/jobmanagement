'use client';

import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Button, Card, Table } from 'react-bootstrap';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { AssigneeStatusList } from '@/components/ui/AssigneeStatusList';
import { JobProgressBar } from '@/components/ui/ProgressBar';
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
    const same =
      employeeIds.length === currentIds.length &&
      employeeIds.every((id) => currentIds.includes(id));
    if (same) {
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

  const assignedCount = tasks.filter((t) => getTaskAssigneeIds(t).length > 0).length;

  return (
    <>
      <PageHeader
        title={`Assign — ${job.jobNumber}`}
        subtitle={`${job.title} · ${formatCustomerLabel(job.customer)}`}
        actions={
          <Link href="/admin/assignments" className="btn btn-outline-secondary">
            Back to assignments
          </Link>
        }
      />

      <div className="row g-3 mb-4">
        <div className="col-md-4">
          <Card className="border-0 shadow-sm h-100">
            <Card.Body>
              <div className="text-muted small text-uppercase">Progress</div>
              <div className="mt-2">
                <JobProgressBar value={job.progress ?? 0} />
              </div>
            </Card.Body>
          </Card>
        </div>
        <div className="col-md-4">
          <Card className="border-0 shadow-sm h-100">
            <Card.Body>
              <div className="text-muted small text-uppercase">Job status</div>
              <div className="mt-2">
                <StatusBadge status={job.status} />
              </div>
            </Card.Body>
          </Card>
        </div>
        <div className="col-md-4">
          <Card className="border-0 shadow-sm h-100">
            <Card.Body>
              <div className="text-muted small text-uppercase">Assignment</div>
              <div className="fs-5 fw-semibold mt-1">
                {assignedCount}/{tasks.length} work types assigned
              </div>
            </Card.Body>
          </Card>
        </div>
      </div>

      <Card className="border-0 shadow-sm">
        <Card.Header className="bg-white fw-semibold">
          Assign multiple employees to each work type
        </Card.Header>
        <div className="table-responsive">
          <Table hover className="mb-0 align-middle">
            <thead className="table-light">
              <tr>
                <th style={{ width: 70 }}>Sr. No</th>
                <th>Work type</th>
                <th>Overall status</th>
                <th style={{ minWidth: 220 }}>Employee work status</th>
                <th style={{ minWidth: 280 }}>Select employees</th>
                <th style={{ width: 130 }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {tasks.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center text-muted py-4">
                    No work types on this job
                  </td>
                </tr>
              ) : (
                tasks.map((task, index) => {
                  const selected = selection[task.id] ?? [];
                  return (
                    <tr key={task.id}>
                      <td>{index + 1}</td>
                      <td>
                        <div className="fw-semibold">
                          {task.jobWorkType?.name ?? '—'}
                        </div>
                        <div className="small text-muted">
                          Seq {task.sequence}
                          {task.jobWorkType?.code
                            ? ` · ${task.jobWorkType.code}`
                            : ''}
                        </div>
                      </td>
                      <td>
                        <StatusBadge status={task.status} />
                      </td>
                      <td>
                        <AssigneeStatusList task={task} />
                      </td>
                      <td>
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
                      </td>
                      <td>
                        <Button
                          size="sm"
                          variant={
                            getTaskAssigneeIds(task).length
                              ? 'outline-primary'
                              : 'primary'
                          }
                          disabled={savingId === task.id}
                          onClick={() => submitAssign(task)}
                        >
                          {savingId === task.id ? 'Saving…' : 'Save'}
                        </Button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </Table>
        </div>
      </Card>
    </>
  );
}
