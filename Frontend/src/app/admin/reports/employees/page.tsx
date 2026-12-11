'use client';

import { useCallback, useEffect, useState } from 'react';
import { Button, Col, Form, Row } from 'react-bootstrap';
import { toast } from 'react-toastify';
import { format } from 'date-fns';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatCard } from '@/components/ui/StatCard';
import { DataTable } from '@/components/ui/DataTable';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { fetchEmployeeReport } from '@/lib/api/reports';
import { fetchEmployees } from '@/lib/api/employees';
import type { Employee, EmployeeReportResponse } from '@/types';
import { JobWorkTaskStatus } from '@/types';
import { getApiErrorMessage } from '@/lib/errors';

export default function EmployeeReportPage() {
  const [data, setData] = useState<EmployeeReportResponse | null>(null);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [fromInput, setFromInput] = useState('');
  const [toInput, setToInput] = useState('');
  const [statusInput, setStatusInput] = useState('');
  const [employeeIdInput, setEmployeeIdInput] = useState(0);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [status, setStatus] = useState('');
  const [employeeId, setEmployeeId] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setData(
        await fetchEmployeeReport({
          from: from || undefined,
          to: to || undefined,
          status: status || undefined,
          employeeId: employeeId || undefined,
        }),
      );
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [from, to, status, employeeId]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetchEmployees({ page: 1, limit: 100, status: 'ACTIVE' });
        setEmployees(res.data);
      } catch {
        setEmployees([]);
      }
    })();
  }, []);

  const fmt = (value?: string | null) => {
    if (!value) return '—';
    try {
      return format(new Date(value), 'dd MMM yyyy HH:mm');
    } catch {
      return value;
    }
  };

  return (
    <>
      <PageHeader
        title="Employee work report"
        subtitle="Assignments with work status by employee"
      />

      <Form autoComplete="off"
        className="row g-3 mb-3 align-items-end"
        onSubmit={(e) => {
          e.preventDefault();
          setFrom(fromInput);
          setTo(toInput);
          setStatus(statusInput);
          setEmployeeId(employeeIdInput);
        }}
      >
        <Col md={2}>
          <Form.Label>From</Form.Label>
          <Form.Control
            type="date"
            value={fromInput}
            onChange={(e) => setFromInput(e.target.value)}
          />
        </Col>
        <Col md={2}>
          <Form.Label>To</Form.Label>
          <Form.Control
            type="date"
            value={toInput}
            onChange={(e) => setToInput(e.target.value)}
          />
        </Col>
        <Col md={3}>
          <Form.Label>Employee</Form.Label>
          <Form.Select
            value={employeeIdInput}
            onChange={(e) => setEmployeeIdInput(Number(e.target.value))}
          >
            <option value={0}>All employees</option>
            {employees.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name} ({e.employeeCode})
              </option>
            ))}
          </Form.Select>
        </Col>
        <Col md={3}>
          <Form.Label>Status</Form.Label>
          <Form.Select
            value={statusInput}
            onChange={(e) => setStatusInput(e.target.value)}
          >
            <option value="">All statuses</option>
            {Object.values(JobWorkTaskStatus).map((s) => (
              <option key={s} value={s}>
                {s.replace(/_/g, ' ')}
              </option>
            ))}
          </Form.Select>
        </Col>
        <Col md={2}>
          <Button type="submit" className="w-100">
            <i className="bi bi-search me-1" />
            Search
          </Button>
        </Col>
      </Form>

      {loading || !data ? (
        <LoadingSpinner />
      ) : (
        <>
          <Row className="g-3 mb-4">
            <Col md={3}>
              <StatCard
                title="Assignments"
                value={data.summary.totalAssignments}
                icon="bi-person-check"
              />
            </Col>
            {data.summary.byStatus.map((s) => (
              <Col md={3} key={s.status} lg={2}>
                <StatCard
                  title={s.status.replace(/_/g, ' ')}
                  value={s.count}
                  icon="bi-list-task"
                />
              </Col>
            ))}
          </Row>

          {data.summary.byEmployee.length ? (
            <div className="mb-4">
              <h2 className="h6 mb-2">By employee</h2>
              <DataTable
                rows={data.summary.byEmployee}
                rowKey={(r) => r.employeeId}
                columns={[
                  {
                    key: 'emp',
                    header: 'Employee',
                    render: (r) =>
                      `${r.employeeName ?? '—'} (${r.employeeCode ?? '—'})`,
                  },
                  { key: 'total', header: 'Total', render: (r) => r.total },
                  { key: 'pending', header: 'Pending', render: (r) => r.pending },
                  {
                    key: 'progress',
                    header: 'In progress',
                    render: (r) => r.inProgress,
                  },
                  { key: 'hold', header: 'On hold', render: (r) => r.onHold },
                  {
                    key: 'done',
                    header: 'Completed',
                    render: (r) => r.completed,
                  },
                ]}
              />
            </div>
          ) : null}

          <h2 className="h6 mb-2">Assignment details</h2>
          <DataTable
            rows={data.rows}
            rowKey={(r) => r.assignmentId}
            emptyTitle="No assignments found for these filters"
            columns={[
              {
                key: 'emp',
                header: 'Employee',
                render: (r) =>
                  `${r.employeeName ?? '—'} (${r.employeeCode ?? '—'})`,
              },
              {
                key: 'job',
                header: 'Job',
                render: (r) =>
                  r.jobNumber ? `${r.jobNumber} — ${r.jobTitle ?? ''}` : '—',
              },
              {
                key: 'type',
                header: 'Work type',
                render: (r) => r.workType ?? '—',
              },
              {
                key: 'status',
                header: 'Status',
                render: (r) => <StatusBadge status={r.status} />,
              },
              {
                key: 'assigned',
                header: 'Assigned',
                render: (r) => fmt(r.assignedAt),
              },
              {
                key: 'started',
                header: 'Started',
                render: (r) => fmt(r.startedAt),
              },
              {
                key: 'completed',
                header: 'Completed',
                render: (r) => fmt(r.completedAt),
              },
            ]}
          />
        </>
      )}
    </>
  );
}
