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
import { fetchTaskManagerReport } from '@/lib/api/reports';
import { fetchTaskManagers } from '@/lib/api/taskManagers';
import type { TaskManager, TaskManagerReportResponse } from '@/types';
import { JobWorkTaskStatus } from '@/types';
import { getApiErrorMessage } from '@/lib/errors';

export default function TaskManagerReportPage() {
  const [data, setData] = useState<TaskManagerReportResponse | null>(null);
  const [taskManagers, setTaskManagers] = useState<TaskManager[]>([]);
  const [loading, setLoading] = useState(true);
  const [fromInput, setFromInput] = useState('');
  const [toInput, setToInput] = useState('');
  const [statusInput, setStatusInput] = useState('');
  const [taskManagerIdInput, setTaskManagerIdInput] = useState(0);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [status, setStatus] = useState('');
  const [taskManagerId, setTaskManagerId] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setData(
        await fetchTaskManagerReport({
          from: from || undefined,
          to: to || undefined,
          status: status || undefined,
          taskManagerId: taskManagerId || undefined,
        }),
      );
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [from, to, status, taskManagerId]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetchTaskManagers({
          page: 1,
          limit: 100,
          status: 'ACTIVE',
        });
        setTaskManagers(res.data);
      } catch {
        setTaskManagers([]);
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

  const label = (name?: string | null, username?: string | null) =>
    `${name ?? '—'} (${username ?? '—'})`;

  return (
    <>
      <PageHeader
        title="Task manager report"
        subtitle="Assignments with work status by task manager"
      />

      <Form
        autoComplete="off"
        className="row g-3 mb-3 align-items-end"
        onSubmit={(e) => {
          e.preventDefault();
          setFrom(fromInput);
          setTo(toInput);
          setStatus(statusInput);
          setTaskManagerId(taskManagerIdInput);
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
          <Form.Label>Task manager</Form.Label>
          <Form.Select
            value={taskManagerIdInput}
            onChange={(e) => setTaskManagerIdInput(Number(e.target.value))}
          >
            <option value={0}>All task managers</option>
            {taskManagers.map((tm) => (
              <option key={tm.id} value={tm.id}>
                {tm.name} ({tm.username})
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

          {data.summary.byTaskManager.length ? (
            <div className="mb-4">
              <h2 className="h6 mb-2">By task manager</h2>
              <DataTable
                rows={data.summary.byTaskManager}
                rowKey={(r) => r.taskManagerId}
                columns={[
                  {
                    key: 'tm',
                    header: 'Task manager',
                    render: (r) => label(r.taskManagerName, r.taskManagerUsername),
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
                key: 'tm',
                header: 'Task manager',
                render: (r) => label(r.taskManagerName, r.taskManagerUsername),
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
