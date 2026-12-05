'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Button, Col, Form, Row } from 'react-bootstrap';
import { toast } from 'react-toastify';
import { format } from 'date-fns';
import { PageHeader } from '@/components/ui/PageHeader';
import { DataTable } from '@/components/ui/DataTable';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { StatCard } from '@/components/ui/StatCard';
import {
  createSalaryPayment,
  deleteSalaryPayment,
  fetchAttendanceEmployees,
  fetchMonthlySalaryReport,
  fetchSalaryPayments,
} from '@/lib/api/salary';
import type {
  Employee,
  MonthlySalaryReportRow,
  SalaryPayment,
} from '@/types';
import { SalaryPaymentMethod } from '@/types';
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

export default function SalaryPaymentsPage() {
  return (
    <Suspense fallback={<LoadingSpinner />}>
      <SalaryPaymentsContent />
    </Suspense>
  );
}

function SalaryPaymentsContent() {
  const { isSuperAdmin } = useAuth();
  const searchParams = useSearchParams();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [rows, setRows] = useState<SalaryPayment[]>([]);
  const [summary, setSummary] = useState<MonthlySalaryReportRow | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<SalaryPayment | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);
  const [employeeId, setEmployeeId] = useState(
    Number(searchParams.get('employeeId') || 0),
  );
  const [year, setYear] = useState(Number(searchParams.get('year') || 0));
  const [month, setMonth] = useState(Number(searchParams.get('month') || 0));
  const [amount, setAmount] = useState(searchParams.get('amount') || '');
  const [paymentMethod, setPaymentMethod] = useState(SalaryPaymentMethod.CASH);
  const [paymentDate, setPaymentDate] = useState('');
  const [notes, setNotes] = useState('');
  const [ready, setReady] = useState(false);
  const [amountTouched, setAmountTouched] = useState(
    Boolean(searchParams.get('amount')),
  );

  useEffect(() => {
    const now = new Date();
    setYear((y) => y || now.getFullYear());
    setMonth((m) => m || now.getMonth() + 1);
    setPaymentDate((prev) => prev || now.toISOString().slice(0, 10));
    setReady(true);
  }, []);

  useEffect(() => {
    if (!isSuperAdmin) return;
    (async () => {
      try {
        setEmployees(await fetchAttendanceEmployees());
      } catch (e) {
        toast.error(getApiErrorMessage(e));
        setEmployees([]);
      }
    })();
  }, [isSuperAdmin]);

  const load = useCallback(async () => {
    if (!isSuperAdmin || !year || !month) return;
    setLoading(true);
    try {
      const paymentsPromise = fetchSalaryPayments({
        year,
        month,
        employeeId: employeeId || undefined,
      });

      if (employeeId) {
        const [payments, report] = await Promise.all([
          paymentsPromise,
          fetchMonthlySalaryReport({ year, month, employeeId }),
        ]);
        setRows(payments);
        const row = report.rows[0] ?? null;
        setSummary(row);
        if (row && !amountTouched) {
          setAmount(row.balance > 0 ? String(row.balance) : String(row.payable));
        }
      } else {
        setRows(await paymentsPromise);
        setSummary(null);
      }
    } catch (e) {
      toast.error(getApiErrorMessage(e));
      setSummary(null);
    } finally {
      setLoading(false);
    }
  }, [year, month, employeeId, amountTouched, isSuperAdmin]);

  useEffect(() => {
    if (!ready) return;
    load();
  }, [ready, load]);

  const onEmployeeChange = (id: number) => {
    setEmployeeId(id);
    setAmountTouched(false);
  };

  const onMonthChange = (value: number) => {
    setMonth(value);
    setAmountTouched(false);
  };

  const onYearChange = (value: number) => {
    setYear(value);
    setAmountTouched(false);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!employeeId || !amount || !paymentDate || !year || !month) {
      toast.error('Select employee, month, and payment details');
      return;
    }
    setSaving(true);
    try {
      await createSalaryPayment({
        employeeId,
        year,
        month,
        amount: Number(amount),
        paymentMethod,
        paymentDate,
        notes: notes || undefined,
      });
      toast.success('Salary payment recorded');
      setNotes('');
      setAmountTouched(false);
      await load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setDeletingBusy(true);
    try {
      await deleteSalaryPayment(deleting.id);
      toast.success('Payment deleted');
      setDeleting(null);
      setAmountTouched(false);
      await load();
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    } finally {
      setDeletingBusy(false);
    }
  };

  if (!isSuperAdmin) {
    return (
      <PageHeader title="Access denied" subtitle="Super Admin role required" />
    );
  }

  return (
    <>
      <PageHeader
        title="Salary payments"
        subtitle="Select employee and month, then record payment"
      />

      <Form onSubmit={submit}>
        <div className="row g-3 mb-3">
          <div className="col-md-4">
            <Form.Label>Employee</Form.Label>
            <Form.Select
              required
              value={employeeId}
              onChange={(e) => onEmployeeChange(Number(e.target.value))}
            >
              <option value={0}>Select employee</option>
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.name} ({emp.employeeCode})
                </option>
              ))}
            </Form.Select>
          </div>
          <div className="col-md-2">
            <Form.Label>Year</Form.Label>
            <Form.Control
              type="number"
              min={2000}
              max={2100}
              required
              value={year || ''}
              onChange={(e) => onYearChange(Number(e.target.value))}
            />
          </div>
          <div className="col-md-3">
            <Form.Label>Month</Form.Label>
            <Form.Select
              required
              value={month || 0}
              onChange={(e) => onMonthChange(Number(e.target.value))}
            >
              <option value={0}>Select month</option>
              {MONTHS.map((name, idx) => (
                <option key={name} value={idx + 1}>
                  {name}
                </option>
              ))}
            </Form.Select>
          </div>
          <div className="col-md-3">
            <Form.Label>Payment date</Form.Label>
            <Form.Control
              type="date"
              required
              value={paymentDate}
              onChange={(e) => setPaymentDate(e.target.value)}
            />
          </div>
        </div>

        {employeeId && year && month ? (
          loading && !summary ? (
            <LoadingSpinner />
          ) : summary ? (
            <Row className="g-3 mb-3">
              <Col md={4}>
                <StatCard
                  title="Days present"
                  value={summary.presentDays}
                  icon="bi-check-circle"
                />
              </Col>
              <Col md={4}>
                <StatCard
                  title="Total payment amount"
                  value={formatMoney(summary.payable)}
                  icon="bi-wallet2"
                />
              </Col>
              <Col md={4}>
                <StatCard
                  title="Balance"
                  value={formatMoney(summary.balance)}
                  icon="bi-piggy-bank"
                />
              </Col>
            </Row>
          ) : null
        ) : null}

        <div className="row g-3 mb-3">
          <div className="col-md-3">
            <Form.Label>Amount</Form.Label>
            <Form.Control
              type="number"
              min={0.01}
              step="0.01"
              required
              value={amount}
              onChange={(e) => {
                setAmountTouched(true);
                setAmount(e.target.value);
              }}
              placeholder="0.00"
            />
          </div>
          <div className="col-md-3">
            <Form.Label>Payment method</Form.Label>
            <Form.Select
              value={paymentMethod}
              onChange={(e) =>
                setPaymentMethod(e.target.value as SalaryPaymentMethod)
              }
            >
              {Object.values(SalaryPaymentMethod).map((m) => (
                <option key={m} value={m}>
                  {m.replace(/_/g, ' ')}
                </option>
              ))}
            </Form.Select>
          </div>
          <div className="col-md-6">
            <Form.Label>Notes</Form.Label>
            <Form.Control
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional"
            />
          </div>
        </div>

        <div className="d-flex flex-wrap gap-2 align-items-center justify-content-between mb-3">
          <div className="text-muted small">
            {month ? MONTHS[month - 1] : '…'} {year || ''}
            {employeeId
              ? ` · ${employees.find((e) => e.id === employeeId)?.name ?? 'Employee'}`
              : ' · Select employee'}
            {summary ? ` · Paid ${formatMoney(summary.paid)}` : ''}
          </div>
          <Button
            type="submit"
            size="sm"
            disabled={
              saving || !employeeId || !amount || !paymentDate || !year || !month
            }
          >
            {saving ? 'Saving…' : 'Record payment'}
          </Button>
        </div>
      </Form>

      {loading && !rows.length ? (
        <LoadingSpinner />
      ) : (
        <DataTable
          rows={rows}
          rowKey={(r) => r.id}
          emptyTitle="No payments found"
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
              key: 'emp',
              header: 'Employee',
              render: (r) =>
                `${r.employee?.name ?? r.employeeId} (${r.employee?.employeeCode ?? '—'})`,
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
            {
              key: 'actions',
              header: '',
              render: (r) => (
                <Button
                  size="sm"
                  variant="outline-danger"
                  onClick={() => setDeleting(r)}
                >
                  Delete
                </Button>
              ),
            },
          ]}
        />
      )}

      <ConfirmModal
        show={!!deleting}
        title="Delete payment"
        message="Delete this salary payment?"
        confirmLabel="Delete"
        loading={deletingBusy}
        onConfirm={confirmDelete}
        onHide={() => setDeleting(null)}
      />
    </>
  );
}
