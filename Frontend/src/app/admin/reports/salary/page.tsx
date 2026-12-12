'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Button, Col, Form, Row } from 'react-bootstrap';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatCard } from '@/components/ui/StatCard';
import { DataTable } from '@/components/ui/DataTable';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import {
  fetchAttendanceEmployees,
  fetchMonthlySalaryReport,
} from '@/lib/api/salary';
import type { Employee, MonthlySalaryReportResponse } from '@/types';
import { getApiErrorMessage } from '@/lib/errors';
import { formatMoney } from '@/lib/format';
import { useAuth } from '@/contexts/AuthContext';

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

export default function SalaryReportPage() {
  const { isSuperAdmin } = useAuth();
  const [data, setData] = useState<MonthlySalaryReportResponse | null>(null);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [yearInput, setYearInput] = useState(0);
  const [monthInput, setMonthInput] = useState(0);
  const [employeeIdInput, setEmployeeIdInput] = useState(0);
  const [year, setYear] = useState(0);
  const [month, setMonth] = useState(0);
  const [employeeId, setEmployeeId] = useState(0);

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
    if (!year || !month || !isSuperAdmin) return;
    setLoading(true);
    try {
      setData(
        await fetchMonthlySalaryReport({
          year,
          month,
          employeeId: employeeId || undefined,
        }),
      );
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [year, month, employeeId, isSuperAdmin]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!isSuperAdmin) return;
    (async () => {
      try {
        setEmployees(await fetchAttendanceEmployees());
      } catch {
        setEmployees([]);
      }
    })();
  }, [isSuperAdmin]);

  if (!isSuperAdmin) {
    return (
      <PageHeader title="Access denied" subtitle="Super Admin role required" />
    );
  }

  return (
    <>
      <PageHeader
        title="Monthly salary report"
        subtitle="Present/absent days, payable, paid, and balance"
      />

      <Form autoComplete="off"
        className="row g-3 mb-3 align-items-end"
        onSubmit={(e) => {
          e.preventDefault();
          setYear(yearInput);
          setMonth(monthInput);
          setEmployeeId(employeeIdInput);
        }}
      >
        <Col md={2}>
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
        <Col md={4}>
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
                title="Employees"
                value={data.summary.employeeCount}
                icon="bi-people"
              />
            </Col>
            <Col md={4} lg>
              <StatCard
                title="Present days"
                value={data.summary.totalPresentDays}
                icon="bi-check-circle"
              />
            </Col>
            <Col md={4} lg>
              <StatCard
                title="Absent days"
                value={data.summary.totalAbsentDays}
                icon="bi-x-circle"
              />
            </Col>
            <Col md={4} lg>
              <StatCard
                title="Payable"
                value={formatMoney(data.summary.totalPayable)}
                icon="bi-wallet2"
              />
            </Col>
            <Col md={4} lg>
              <StatCard
                title="Paid"
                value={formatMoney(data.summary.totalPaid)}
                icon="bi-cash"
              />
            </Col>
            <Col md={4} lg>
              <StatCard
                title="Advance"
                value={formatMoney(data.summary.totalAdvance ?? 0)}
                icon="bi-cash-coin"
              />
            </Col>
            <Col md={4} lg>
              <StatCard
                title="Overtime"
                value={formatMoney(data.summary.totalOvertime ?? 0)}
                icon="bi-clock-history"
              />
            </Col>
            <Col md={4} lg>
              <StatCard
                title="Balance"
                value={formatMoney(data.summary.totalBalance)}
                icon="bi-piggy-bank"
              />
            </Col>
          </Row>

          <DataTable
            rows={data.rows}
            rowKey={(r) => r.employeeId}
            emptyTitle="No employees found"
            columns={[
              {
                key: 'emp',
                header: 'Employee',
                render: (r) => `${r.employeeName} (${r.employeeCode})`,
              },
              {
                key: 'type',
                header: 'Type',
                render: (r) => r.salaryType,
              },
              {
                key: 'rate',
                header: 'Rate',
                render: (r) => formatMoney(r.salaryAmount),
              },
              {
                key: 'present',
                header: 'Present',
                render: (r) => r.presentDays,
              },
              {
                key: 'absent',
                header: 'Absent',
                render: (r) => r.absentDays,
              },
              {
                key: 'payable',
                header: 'Payable',
                render: (r) => formatMoney(r.payable),
              },
              {
                key: 'paid',
                header: 'Paid',
                render: (r) => formatMoney(r.paid),
              },
              {
                key: 'advance',
                header: 'Advance',
                render: (r) => formatMoney(r.advance ?? 0),
              },
              {
                key: 'overtime',
                header: 'Overtime',
                render: (r) =>
                  r.overtimeAmount
                    ? `${formatMoney(r.overtimeAmount)} (${r.overtimeHours ?? 0} h)`
                    : formatMoney(0),
              },
              {
                key: 'balance',
                header: 'Balance',
                render: (r) => formatMoney(r.balance),
              },
              {
                key: 'actions',
                header: '',
                render: (r) =>
                  r.balance > 0 ? (
                    <Link
                      href={`/admin/salary/payments/new?employeeId=${r.employeeId}&year=${year}&month=${month}&amount=${r.balance}`}
                      className="btn btn-sm btn-outline-primary"
                    >
                      Add payment
                    </Link>
                  ) : (
                    '—'
                  ),
              },
            ]}
          />
        </>
      )}
    </>
  );
}
