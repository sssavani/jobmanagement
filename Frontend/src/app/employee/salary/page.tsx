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
import {
  fetchMySalaryStatus,
  type EmployeeSalaryStatusResponse,
} from '@/lib/api/salary';
import { getApiErrorMessage } from '@/lib/errors';
import { formatMoney } from '@/lib/format';

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export default function EmployeeSalaryPage() {
  const [data, setData] = useState<EmployeeSalaryStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [yearInput, setYearInput] = useState(0);
  const [monthInput, setMonthInput] = useState(0);
  const [year, setYear] = useState(0);
  const [month, setMonth] = useState(0);

  useEffect(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth() + 1;
    setYearInput((v) => v || y);
    setMonthInput((v) => v || m);
    setYear((v) => v || y);
    setMonth((v) => v || m);
  }, []);

  const load = useCallback(async () => {
    if (!year || !month) return;
    setLoading(true);
    try {
      setData(await fetchMySalaryStatus({ year, month }));
    } catch (e) {
      toast.error(getApiErrorMessage(e));
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [year, month]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <>
      <PageHeader
        title="Salary status"
        subtitle="Your attendance, advance, and payment status for the month"
      />

      <Form autoComplete="off"
        className="row g-3 mb-3 align-items-end"
        onSubmit={(e) => {
          e.preventDefault();
          setYear(yearInput);
          setMonth(monthInput);
        }}
      >
        <Col md={3}>
          <Form.Label>Year</Form.Label>
          <Form.Control
            type="number"
            min={2000}
            max={2100}
            value={yearInput || ''}
            onChange={(e) => setYearInput(Number(e.target.value))}
          />
        </Col>
        <Col md={3}>
          <Form.Label>Month</Form.Label>
          <Form.Select
            value={monthInput || 0}
            onChange={(e) => setMonthInput(Number(e.target.value))}
          >
            {MONTHS.map((name, idx) => (
              <option key={name} value={idx + 1}>
                {name}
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
            <Col md={4} lg>
              <StatCard
                title="Days present"
                value={data.summary.presentDays}
                icon="bi-check-circle"
              />
            </Col>
            <Col md={4} lg>
              <StatCard
                title="Days absent"
                value={data.summary.absentDays}
                icon="bi-x-circle"
              />
            </Col>
            <Col md={4} lg>
              <StatCard
                title="Payable"
                value={formatMoney(data.summary.payable)}
                icon="bi-wallet2"
              />
            </Col>
            <Col md={4} lg>
              <StatCard
                title="Advance"
                value={formatMoney(data.summary.advance)}
                icon="bi-cash-coin"
              />
            </Col>
            <Col md={4} lg>
              <StatCard
                title="Overtime"
                value={formatMoney(data.summary.overtime ?? 0)}
                icon="bi-clock-history"
              />
            </Col>
            <Col md={4} lg>
              <StatCard
                title="Paid"
                value={formatMoney(data.summary.paid)}
                icon="bi-cash"
              />
            </Col>
            <Col md={4} lg>
              <StatCard
                title="Balance"
                value={formatMoney(data.summary.balance)}
                icon="bi-piggy-bank"
              />
            </Col>
          </Row>

          <div className="text-muted small mb-4">
            {data.summary.salaryType} · Rate{' '}
            {formatMoney(data.summary.salaryAmount)}
          </div>

          <h2 className="h6 mb-2">
            Attendance — {MONTHS[month - 1]} {year}
          </h2>
          <div className="mb-4">
            <DataTable
              rows={data.attendance}
              rowKey={(r) => r.id}
              emptyTitle="No attendance marked"
              columns={[
                {
                  key: 'date',
                  header: 'Date',
                  render: (r) =>
                    r.date ? format(new Date(r.date), 'dd MMM yyyy') : '—',
                },
                {
                  key: 'status',
                  header: 'Status',
                  render: (r) => <StatusBadge status={r.status} />,
                },
                {
                  key: 'remarks',
                  header: 'Remarks',
                  render: (r) => r.remarks || '—',
                },
              ]}
            />
          </div>

          <h2 className="h6 mb-2">
            Advances — {MONTHS[month - 1]} {year}
          </h2>
          <div className="mb-4">
            <DataTable
              rows={data.advances}
              rowKey={(r) => r.id}
              emptyTitle="No advances recorded"
              columns={[
                {
                  key: 'date',
                  header: 'Date',
                  render: (r) =>
                    r.advanceDate
                      ? format(new Date(r.advanceDate), 'dd MMM yyyy')
                      : '—',
                },
                {
                  key: 'amount',
                  header: 'Amount',
                  render: (r) => formatMoney(r.amount),
                },
                {
                  key: 'description',
                  header: 'Description',
                  render: (r) => r.description || '—',
                },
              ]}
            />
          </div>

          <h2 className="h6 mb-2">
            Payments — {MONTHS[month - 1]} {year}
          </h2>
          <DataTable
            rows={data.payments}
            rowKey={(r) => r.id}
            emptyTitle="No payments recorded"
            columns={[
              {
                key: 'date',
                header: 'Paid on',
                render: (r) =>
                  r.paymentDate
                    ? format(new Date(r.paymentDate), 'dd MMM yyyy')
                    : '—',
              },
              {
                key: 'amount',
                header: 'Amount',
                render: (r) => formatMoney(r.amount),
              },
              {
                key: 'method',
                header: 'Method',
                render: (r) => r.paymentMethod.replace(/_/g, ' '),
              },
              {
                key: 'notes',
                header: 'Notes',
                render: (r) => r.notes || '—',
              },
            ]}
          />
        </>
      )}
    </>
  );
}
