'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button, Card, Form } from 'react-bootstrap';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { BackButton } from '@/components/ui/BackButton';
import { createCredit } from '@/lib/api/finance';
import { fetchEmployees } from '@/lib/api/employees';
import { getApiErrorMessage } from '@/lib/errors';
import type { Employee } from '@/types';

export default function NewCashCreditPage() {
  const router = useRouter();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    employeeId: 0,
    amount: '',
    creditDate: '',
    notes: '',
  });

  useEffect(() => {
    setForm((f) =>
      f.creditDate ? f : { ...f, creditDate: new Date().toISOString().slice(0, 10) },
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

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await createCredit({
        employeeId: form.employeeId,
        amount: Number(form.amount),
        creditDate: form.creditDate,
        notes: form.notes || undefined,
      });
      toast.success('Cash credited to employee');
      router.push('/admin/finance/credits');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Credit cash"
        subtitle="Credit money to an employee"
        actions={<BackButton href="/admin/finance/credits" />}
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
                    setForm((f) => ({ ...f, employeeId: Number(e.target.value) }))
                  }
                >
                  <option value={0}>Select employee</option>
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.name} ({emp.employeeCode})
                    </option>
                  ))}
                </Form.Select>
              </div>
              <div className="col-md-6">
                <Form.Label>Amount</Form.Label>
                <Form.Control
                  type="number"
                  min={0.01}
                  step="0.01"
                  required
                  value={form.amount}
                  onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
                />
              </div>
              <div className="col-md-6">
                <Form.Label>Date</Form.Label>
                <Form.Control
                  type="date"
                  required
                  value={form.creditDate}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, creditDate: e.target.value }))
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
            <div className="d-flex gap-2 mt-4">
              <Button
                type="submit"
                disabled={
                  saving || !form.employeeId || !form.amount || !form.creditDate
                }
              >
                {saving ? 'Saving…' : 'Credit cash'}
              </Button>
              <Button
                type="button"
                variant="outline-secondary"
                onClick={() => router.push('/admin/finance/credits')}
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
