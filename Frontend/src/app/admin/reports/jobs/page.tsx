'use client';

import { useCallback, useEffect, useState } from 'react';
import { Button, Col, Form, Row } from 'react-bootstrap';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatCard } from '@/components/ui/StatCard';
import { DataTable } from '@/components/ui/DataTable';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { JobProgressBar } from '@/components/ui/ProgressBar';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { fetchJobReport } from '@/lib/api/reports';
import { fetchCustomers } from '@/lib/api/customers';
import type { Customer, JobReportResponse } from '@/types';
import { JobStatus } from '@/types';
import { getApiErrorMessage } from '@/lib/errors';
import { formatCustomerLabel } from '@/lib/formatCustomer';

export default function JobReportPage() {
  const [data, setData] = useState<JobReportResponse | null>(null);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [fromInput, setFromInput] = useState('');
  const [toInput, setToInput] = useState('');
  const [statusInput, setStatusInput] = useState('');
  const [customerIdInput, setCustomerIdInput] = useState(0);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [status, setStatus] = useState('');
  const [customerId, setCustomerId] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setData(
        await fetchJobReport({
          from: from || undefined,
          to: to || undefined,
          status: status || undefined,
          customerId: customerId || undefined,
        }),
      );
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [from, to, status, customerId]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetchCustomers({ page: 1, limit: 100 });
        setCustomers(res.data);
      } catch {
        setCustomers([]);
      }
    })();
  }, []);

  return (
    <>
      <PageHeader title="Job report" subtitle="Jobs by status, progress, and due date" />

      <Form autoComplete="off"
        className="row g-3 mb-3 align-items-end"
        onSubmit={(e) => {
          e.preventDefault();
          setFrom(fromInput);
          setTo(toInput);
          setStatus(statusInput);
          setCustomerId(customerIdInput);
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
          <Form.Label>Status</Form.Label>
          <Form.Select
            value={statusInput}
            onChange={(e) => setStatusInput(e.target.value)}
          >
            <option value="">All statuses</option>
            {Object.values(JobStatus).map((s) => (
              <option key={s} value={s}>
                {s.replace(/_/g, ' ')}
              </option>
            ))}
          </Form.Select>
        </Col>
        <Col md={3}>
          <Form.Label>Company Name</Form.Label>
          <Form.Select
            value={customerIdInput}
            onChange={(e) => setCustomerIdInput(Number(e.target.value))}
          >
            <option value={0}>All customers</option>
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {formatCustomerLabel(c)}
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
              <StatCard title="Total jobs" value={data.summary.total} icon="bi-briefcase" />
            </Col>
            <Col md={3}>
              <StatCard title="Overdue" value={data.summary.overdue} icon="bi-exclamation-triangle" />
            </Col>
            {data.summary.byStatus
              .filter((s) => s.count > 0)
              .slice(0, 2)
              .map((s) => (
                <Col md={3} key={s.status}>
                  <StatCard
                    title={s.status.replace(/_/g, ' ')}
                    value={s.count}
                    icon="bi-bar-chart"
                  />
                </Col>
              ))}
          </Row>

          <DataTable
            rows={data.rows}
            rowKey={(r) => r.id}
            emptyTitle="No jobs found for these filters"
            columns={[
              {
                key: 'customer',
                header: 'Company Name',
                render: (r) =>
                  formatCustomerLabel({
                    customerName: r.customerName,
                    companyName: r.companyName,
                  }),
              },
              { key: 'title', header: 'Title', render: (r) => r.title },
              { key: 'job', header: 'Job', render: (r) => r.jobNumber },
              {
                key: 'status',
                header: 'Status',
                render: (r) => <StatusBadge status={r.status} />,
              },
              {
                key: 'priority',
                header: 'Priority',
                render: (r) => <StatusBadge status={r.priority} />,
              },
              {
                key: 'due',
                header: 'Due',
                render: (r) => (
                  <span className={r.overdue ? 'text-danger fw-semibold' : undefined}>
                    {r.dueDate ?? '—'}
                  </span>
                ),
              },
              {
                key: 'progress',
                header: 'Progress',
                render: (r) => (
                  <div style={{ minWidth: 140 }}>
                    <JobProgressBar value={r.progress} />
                  </div>
                ),
              },
            ]}
          />
        </>
      )}
    </>
  );
}
