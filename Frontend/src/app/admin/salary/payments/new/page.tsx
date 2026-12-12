'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button, Col, Form, Row } from 'react-bootstrap';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { BackButton } from '@/components/ui/BackButton';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { StatCard } from '@/components/ui/StatCard';
import {
  createSalaryPayment,
  downloadSalarySlip,
  fetchAttendanceEmployees,
  fetchMonthlySalaryReport,
} from '@/lib/api/salary';
import type { Employee, MonthlySalaryReportRow } from '@/types';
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

export default function NewSalaryPaymentPage() {
  return (
    <Suspense fallback={<LoadingSpinner />}>
      <NewSalaryPaymentContent />
    </Suspense>
  );
}

function NewSalaryPaymentContent() {
  const { isSuperAdmin } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [summary, setSummary] = useState<MonthlySalaryReportRow | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [employeeId, setEmployeeId] = useState(
    Number(searchParams.get('employeeId') || 0),
  );
  const [year, setYear] = useState(Number(searchParams.get('year') || 0));
  const [month, setMonth] = useState(Number(searchParams.get('month') || 0));
  const [amount, setAmount] = useState(searchParams.get('amount') || '');
  const [paymentMethod, setPaymentMethod] = useState(SalaryPaymentMethod.CASH);
  const [paymentDate, setPaymentDate] = useState('');
  const [notes, setNotes] = useState('');
  const [amountTouched, setAmountTouched] = useState(
    Boolean(searchParams.get('amount')),
  );

  useEffect(() => {
    const now = new Date();
    setYear((y) => y || now.getFullYear());
    setMonth((m) => m || now.getMonth() + 1);
    setPaymentDate((prev) => prev || now.toISOString().slice(0, 10));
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

  const loadSummary = useCallback(async () => {
    if (!isSuperAdmin || !employeeId || !year || !month) {
      setSummary(null);
      return;
    }
    setSummaryLoading(true);
    try {
      const report = await fetchMonthlySalaryReport({
        year,
        month,
        employeeId,
      });
      const row = report.rows[0] ?? null;
      setSummary(row);
      if (row && !amountTouched) {
        setAmount(String(Math.max(row.balance, 0)));
      }
    } catch (e) {
      toast.error(getApiErrorMessage(e));
      setSummary(null);
    } finally {
      setSummaryLoading(false);
    }
  }, [employeeId, year, month, amountTouched, isSuperAdmin]);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!employeeId || !amount || !paymentDate || !year || !month) {
      toast.error('Select employee, month, and payment details');
      return;
    }
    setSaving(true);
    try {
      const payment = await createSalaryPayment({
        employeeId,
        year,
        month,
        amount: Number(amount),
        paymentMethod,
        paymentDate,
        notes: notes || undefined,
      });
      toast.success('Salary payment recorded');
      try {
        await downloadSalarySlip(payment.id);
      } catch {
        toast.warning(
          'Payment saved, but the salary slip could not be downloaded. Use Print in Salary payments.',
        );
      }
      router.push('/admin/salary/payments');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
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
        title="Add payment"
        subtitle="Select employee and month, then add payment"
        actions={<BackButton href="/admin/salary/payments" />}
      />

      <Form autoComplete="off" onSubmit={submit}>
        <div className="d-flex flex-column gap-3 mb-3">
          <div>
            <Form.Label>Employee</Form.Label>
            <Form.Select
              required
              value={employeeId}
              onChange={(e) => {
                setEmployeeId(Number(e.target.value));
                setAmountTouched(false);
              }}
            >
              <option value={0}>Select employee</option>
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.name} ({emp.employeeCode})
                </option>
              ))}
            </Form.Select>
          </div>
          <div>
            <Form.Label>Payment date</Form.Label>
            <Form.Control
              type="date"
              required
              value={paymentDate}
              onChange={(e) => setPaymentDate(e.target.value)}
            />
          </div>
          <div>
            <Form.Label>Year</Form.Label>
            <Form.Control
              type="number"
              min={2000}
              max={2100}
              required
              value={year || ''}
              onChange={(e) => {
                setYear(Number(e.target.value));
                setAmountTouched(false);
              }}
            />
          </div>
          <div>
            <Form.Label>Month</Form.Label>
            <Form.Select
              required
              value={month || 0}
              onChange={(e) => {
                setMonth(Number(e.target.value));
                setAmountTouched(false);
              }}
            >
              <option value={0}>Select month</option>
              {MONTHS.map((name, idx) => (
                <option key={name} value={idx + 1}>
                  {name}
                </option>
              ))}
            </Form.Select>
          </div>
        </div>

        {employeeId && year && month ? (
          summaryLoading && !summary ? (
            <LoadingSpinner />
          ) : summary ? (
            <Row className="g-3 mb-3 row-cols-1 row-cols-md-3 row-cols-xl-4">
              <Col>
                <StatCard
                  title="Days present"
                  value={summary.presentDays}
                  icon="bi-check-circle"
                />
              </Col>
              <Col>
                <StatCard
                  title="Salary"
                  value={formatMoney(summary.payable)}
                  icon="bi-wallet2"
                />
              </Col>
              <Col>
                <StatCard
                  title={`Overtime${summary.overtimeHours ? ` (${summary.overtimeHours} h)` : ''}`}
                  value={formatMoney(summary.overtimeAmount ?? 0)}
                  icon="bi-clock-history"
                />
              </Col>
              <Col>
                <StatCard
                  title="Total payment amount"
                  value={formatMoney(
                    summary.payable + (summary.overtimeAmount ?? 0),
                  )}
                  icon="bi-cash-stack"
                />
              </Col>
              <Col>
                <StatCard
                  title="Advance"
                  value={formatMoney(summary.advance ?? 0)}
                  icon="bi-cash-coin"
                />
              </Col>
              <Col>
                <StatCard
                  title="Already paid"
                  value={formatMoney(summary.paid ?? 0)}
                  icon="bi-cash"
                />
              </Col>
              <Col>
                <StatCard
                  title="Balance"
                  value={formatMoney(summary.balance)}
                  icon="bi-piggy-bank"
                />
              </Col>
            </Row>
          ) : null
        ) : null}

        <div className="d-flex flex-column gap-3 mb-3">
          <div>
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
          <div>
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
          <div>
            <Form.Label>Notes</Form.Label>
            <Form.Control
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional"
            />
          </div>
        </div>

        <div className="d-flex flex-wrap gap-2">
          <Button
            type="submit"
            disabled={
              saving || !employeeId || !amount || !paymentDate || !year || !month
            }
          >
            {saving ? 'Saving…' : 'Add payment'}
          </Button>
          <Button
            type="button"
            variant="outline-secondary"
            onClick={() => router.push('/admin/salary/payments')}
          >
            Back
          </Button>
        </div>
      </Form>
    </>
  );
}
