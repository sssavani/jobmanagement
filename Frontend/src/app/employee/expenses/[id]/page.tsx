'use client';

import { Suspense, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Button, Card, Form } from 'react-bootstrap';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import {
  fetchMyExpense,
  updateMyExpenseStatus,
  uploadMyExpenseBill,
} from '@/lib/api/expenses';
import type { Expense } from '@/types';
import { ExpenseStatus } from '@/types';
import { formatCategory, formatMoney } from '@/lib/format';
import { getApiErrorMessage } from '@/lib/errors';

const EMPLOYEE_STATUSES = [
  ExpenseStatus.PENDING,
  ExpenseStatus.IN_PROGRESS,
  ExpenseStatus.SUBMITTED,
] as const;

export default function EmployeeExpenseDetailPage() {
  return (
    <Suspense fallback={<LoadingSpinner />}>
      <EmployeeExpenseDetailContent />
    </Suspense>
  );
}

function EmployeeExpenseDetailContent() {
  const params = useParams();
  const router = useRouter();
  const expenseId = Number(params.id);
  const [expense, setExpense] = useState<Expense | null>(null);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<ExpenseStatus>(ExpenseStatus.PENDING);
  const [billFile, setBillFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const data = await fetchMyExpense(expenseId);
      setExpense(data);
      setStatus(data.status);
    } catch (e) {
      toast.error(getApiErrorMessage(e));
      router.push('/employee/expenses');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (expenseId) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expenseId]);

  const canEditStatus = expense
    ? EMPLOYEE_STATUSES.includes(
        expense.status as (typeof EMPLOYEE_STATUSES)[number],
      )
    : false;

  const saveStatus = async () => {
    if (!EMPLOYEE_STATUSES.includes(status as (typeof EMPLOYEE_STATUSES)[number])) {
      toast.error('You can only set Pending, In Progress, or Submitted');
      return;
    }
    setSaving(true);
    try {
      await updateMyExpenseStatus(expenseId, status);
      toast.success('Status updated');
      await load();
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const saveBill = async () => {
    if (!billFile) {
      toast.error('Choose a bill file first');
      return;
    }
    setSaving(true);
    try {
      await uploadMyExpenseBill(expenseId, billFile);
      toast.success('Bill uploaded');
      setBillFile(null);
      await load();
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  if (loading || !expense) return <LoadingSpinner />;

  return (
    <>
      <PageHeader
        title={expense.title}
        subtitle={`Expense · ${expense.expenseDate?.slice(0, 10) ?? ''}`}
        actions={
          <div className="d-flex gap-2 align-items-center">
            <StatusBadge status={expense.status} />
            {canEditStatus ? (
              <Button
                size="sm"
                variant="outline-primary"
                onClick={() => router.push(`/employee/expenses/${expenseId}/edit`)}
              >
                Edit
              </Button>
            ) : null}
          </div>
        }
      />
      <Card className="border-0 shadow-sm mb-3">
        <Card.Body>
          <p className="mb-2">
            <strong>Category:</strong> {formatCategory(expense.category)}
          </p>
          <p className="mb-2">
            <strong>Job:</strong>{' '}
            {expense.job
              ? `${expense.job.jobNumber} — ${expense.job.title}`
              : '—'}
          </p>
          <p className="mb-2">
            <strong>Summary:</strong>{' '}
            {expense.summary?.trim() ? expense.summary : '—'}
          </p>
          <p className="mb-2">
            <strong>Expense amount:</strong> {formatMoney(expense.expenseAmount)}
          </p>
          {expense.remarks ? (
            <p className="mb-2">
              <strong>Admin remarks:</strong> {expense.remarks}
            </p>
          ) : null}
          <p className="mb-0">
            <strong>Receipt:</strong>{' '}
            {expense.billFileName ? expense.billFileName : 'No receipt uploaded'}
          </p>
        </Card.Body>
      </Card>

      {canEditStatus ? (
        <Card className="border-0 shadow-sm mb-3">
          <Card.Body>
            <h6 className="mb-3">Update status</h6>
            <div className="d-flex flex-wrap gap-2 align-items-end">
              <div style={{ minWidth: 220 }}>
                <Form.Label>Status</Form.Label>
                <Form.Select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as ExpenseStatus)}
                >
                  {EMPLOYEE_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s.replace(/_/g, ' ')}
                    </option>
                  ))}
                </Form.Select>
              </div>
              <Button disabled={saving} onClick={saveStatus}>
                Save status
              </Button>
            </div>
          </Card.Body>
        </Card>
      ) : (
        <Card className="border-0 shadow-sm mb-3">
          <Card.Body className="text-muted small">
            Status is managed by admin after submission ({expense.status.replace(/_/g, ' ')}).
          </Card.Body>
        </Card>
      )}

      <Card className="border-0 shadow-sm mb-3">
        <Card.Body>
          <h6 className="mb-3">Upload bill</h6>
          <Form.Control
            type="file"
            accept="image/*,.pdf"
            className="mb-3"
            onChange={(e) => {
              const input = e.target as HTMLInputElement;
              setBillFile(input.files?.[0] ?? null);
            }}
          />
          <Button variant="outline-primary" disabled={saving || !billFile} onClick={saveBill}>
            {expense.billFileName ? 'Replace bill' : 'Upload bill'}
          </Button>
        </Card.Body>
      </Card>

      <Button variant="outline-secondary" onClick={() => router.push('/employee/expenses')}>
        Back
      </Button>
    </>
  );
}
