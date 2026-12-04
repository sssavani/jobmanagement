'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Button, Card, Form, Table } from 'react-bootstrap';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { JobProgressBar } from '@/components/ui/ProgressBar';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { fetchJob } from '@/lib/api/jobs';
import { assignWorkTask, fetchJobWorkTasks, reassignWorkTask } from '@/lib/api/tasks';
import { fetchEmployees } from '@/lib/api/employees';
import type { Employee, Job, JobWorkTask } from '@/types';
import { getApiErrorMessage } from '@/lib/errors';
import { formatCustomerLabel } from '@/lib/formatCustomer';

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
  const [selection, setSelection] = useState<Record<number, number>>({});
  const [savingId, setSavingId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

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
      const next: Record<number, number> = {};
      t.forEach((task) => {
        if (task.assignedEmployeeId) next[task.id] = task.assignedEmployeeId;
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
    const employeeId = Number(selection[task.id] || 0);
    if (!employeeId) {
      toast.error('Select an employee for this work type');
      return;
    }
    const currentId = task.assignedEmployeeId
      ? Number(task.assignedEmployeeId)
      : null;
    if (currentId && currentId === employeeId) {
      toast.info('Already assigned to this employee — pick someone else to reassign');
      return;
    }
    setSavingId(task.id);
    try {
      if (currentId) {
        await reassignWorkTask(task.id, employeeId);
        toast.success(`${task.jobWorkType?.name ?? 'Task'} reassigned`);
      } else {
        await assignWorkTask(task.id, employeeId);
        toast.success(`${task.jobWorkType?.name ?? 'Task'} assigned`);
      }
      await load();
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    } finally {
      setSavingId(null);
    }
  };

  if (loading || !job) return <LoadingSpinner />;

  const assignedCount = tasks.filter((t) => t.assignedEmployeeId != null).length;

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
          Connect job work types with employees
        </Card.Header>
        <div className="table-responsive">
          <Table hover className="mb-0 align-middle">
            <thead className="table-light">
              <tr>
                <th style={{ width: 70 }}>Sr. No</th>
                <th>Work type</th>
                <th>Status</th>
                <th>Current employee</th>
                <th style={{ minWidth: 220 }}>Select employee</th>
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
                tasks.map((task, index) => (
                  <tr key={task.id}>
                    <td>{index + 1}</td>
                    <td>
                      <div className="fw-semibold">
                        {task.jobWorkType?.name ?? '—'}
                      </div>
                      <div className="small text-muted">
                        Seq {task.sequence}
                        {task.jobWorkType?.code ? ` · ${task.jobWorkType.code}` : ''}
                      </div>
                    </td>
                    <td>
                      <StatusBadge status={task.status} />
                    </td>
                    <td>{task.assignedEmployee?.name ?? '—'}</td>
                    <td>
                      <Form.Select
                        size="sm"
                        value={
                          selection[task.id] != null
                            ? String(selection[task.id])
                            : ''
                        }
                        onChange={(e) => {
                          const value = e.target.value;
                          setSelection((s) => {
                            const next = { ...s };
                            if (!value) delete next[task.id];
                            else next[task.id] = Number(value);
                            return next;
                          });
                        }}
                      >
                        <option value="">Select employee…</option>
                        {employees.map((emp) => (
                          <option key={emp.id} value={String(emp.id)}>
                            {emp.name} ({emp.employeeCode})
                          </option>
                        ))}
                      </Form.Select>
                    </td>
                    <td>
                      <Button
                        size="sm"
                        variant={task.assignedEmployeeId ? 'outline-primary' : 'primary'}
                        disabled={savingId === task.id}
                        onClick={() => submitAssign(task)}
                      >
                        {savingId === task.id
                          ? 'Saving…'
                          : task.assignedEmployeeId
                            ? 'Reassign'
                            : 'Assign'}
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </Table>
        </div>
      </Card>
    </>
  );
}
