'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Alert, Button, Card, Form } from 'react-bootstrap';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { BackButton } from '@/components/ui/BackButton';
import { createReturn, fetchBalance } from '@/lib/api/finance';
import { fetchEmployees } from '@/lib/api/employees';
import { formatMoney } from '@/lib/format';
import { getApiErrorMessage } from '@/lib/errors';
import type { Employee, EmployeeBalance } from '@/types';

export default function NewCashReturnPage() {
  const router = useRouter();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [balance, setBalance] = useState<EmployeeBalance | null>(null);
  const [loadingBalance, setLoadingBalance] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    employeeId: 0,
    amount: '',
    returnDate: '',
    notes: '',
  });

  useEffect(() => {
    setForm((f) =>
      f.returnDate ? f : { ...f, returnDate: new Date().toISOString().slice(0, 10) },
    );
  }, []);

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

  useEffect(() => {
    if (!form.employeeId) {
      setBalance(null);
      return;
    }
    (async () => {
      setLoadingBalance(true);
      try {
        setBalance(await fetchBalance(form.employeeId));
      } catch (e) {
        setBalance(null);
        toast.error(getApiErrorMessage(e));
      } finally {
        setLoadingBalance(false);
      }
    })();
  }, [form.employeeId]);

  const selectedEmployee = employees.find((e) => e.id === form.employeeId);
  const maxReturn = balance?.availableBalance ?? 0;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.employeeId) {
      toast.error('Select an employee');
      return;
    }
    const amount = Number(form.amount);
    if (amount > maxReturn) {
      toast.error(
        `Return amount cannot exceed on hand (${formatMoney(maxReturn)})`,
      );
      return;
    }
    setSaving(true);
    try {
      await createReturn({
        employeeId: form.employeeId,
        amount,
        returnDate: form.returnDate,
        notes: form.notes || undefined,
      });
      toast.success(
        selectedEmployee
          ? `Cash return recorded for ${selectedEmployee.name}`
          : 'Cash return recorded',
      );
      router.push('/admin/finance/returns');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Add cash return"
        subtitle="Select the employee who is returning unused cash"
        actions={<BackButton href="/admin/finance/returns" />}
      />
      <Card className="border-0 shadow-sm">
        <Card.Body>
          <Form onSubmit={submit}>
            <div className="row g-3">
              <div className="col-md-6">
                <Form.Label>Employee</Form.Label>
                <Form.Select
                  required
                  value={form.employeeId}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      employeeId: Number(e.target.value),
                      amount: '',
                    }))
                  }
                >
                  <option value={0}>Select employee</option>
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.name} ({emp.employeeCode})
                    </option>
                  ))}
                </Form.Select>
                <Form.Text className="text-muted">
                  Cash return is recorded against this employee’s balance
                </Form.Text>
              </div>
              <div className="col-md-6">
                <Form.Label>Return amount</Form.Label>
                <Form.Control
                  type="number"
                  min={0.01}
                  step="0.01"
                  max={maxReturn > 0 ? maxReturn : undefined}
                  required
                  disabled={!form.employeeId}
                  value={form.amount}
                  onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
                />
              </div>
              <div className="col-md-6">
                <Form.Label>Date</Form.Label>
                <Form.Control
                  type="date"
                  required
                  value={form.returnDate}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, returnDate: e.target.value }))
                  }
                />
              </div>
              <div className="col-md-6">
                <Form.Label>Notes</Form.Label>
                <Form.Control
                  as="textarea"
                  rows={3}
                  value={form.notes}
                  onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                />
              </div>
            </div>

            {form.employeeId ? (
              <Alert variant="light" className="border mt-4 mb-0">
                <div className="fw-semibold mb-2">
                  {selectedEmployee
                    ? `${selectedEmployee.name} (${selectedEmployee.employeeCode})`
                    : `Employee #${form.employeeId}`}
                </div>
                {loadingBalance ? (
                  <span className="text-muted">Loading balance…</span>
                ) : balance ? (
                  <div className="row g-2 small">
                    <div className="col-sm-3">
                      Credits: <strong>{formatMoney(balance.totalCredits)}</strong>
                    </div>
                    <div className="col-sm-3">
                      Expenses: <strong>{formatMoney(balance.totalExpenses)}</strong>
                    </div>
                    <div className="col-sm-3">
                      Returns: <strong>{formatMoney(balance.totalReturns)}</strong>
                    </div>
                    <div className="col-sm-3">
                      On hand:{' '}
                      <strong className="text-success">
                        {formatMoney(balance.availableBalance)}
                      </strong>
                    </div>
                  </div>
                ) : (
                  <span className="text-muted">Balance unavailable</span>
                )}
              </Alert>
            ) : null}

            <div className="d-flex gap-2 mt-4">
              <Button
                type="submit"
                disabled={
                  saving ||
                  !form.employeeId ||
                  !form.amount ||
                  !form.returnDate ||
                  maxReturn <= 0
                }
              >
                {saving ? 'Saving…' : 'Save return'}
              </Button>
              <Button
                type="button"
                variant="outline-secondary"
                onClick={() => router.push('/admin/finance/returns')}
              >
                Back
              </Button>
            </div>
          </Form>
        </Card.Body>
      </Card>
    </>
  );
}
