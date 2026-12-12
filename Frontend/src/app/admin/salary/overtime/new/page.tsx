'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button, Form } from 'react-bootstrap';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { BackButton } from '@/components/ui/BackButton';
import { SearchableSelect } from '@/components/forms/SearchableSelect';
import { createOvertime, fetchOvertimeEmployees } from '@/lib/api/overtime';
import type { Employee } from '@/types';
import { getApiErrorMessage } from '@/lib/errors';
import { formatMoney } from '@/lib/format';
import { useAuth } from '@/contexts/AuthContext';

export default function NewOvertimePage() {
  const { can } = useAuth();
  const router = useRouter();
  const allowed = can('salary.overtime.add');
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [saving, setSaving] = useState(false);
  const [employeeId, setEmployeeId] = useState(0);
  const [overtimeDate, setOvertimeDate] = useState('');
  const [hours, setHours] = useState('');
  const [ratePerHour, setRatePerHour] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    setOvertimeDate((prev) => prev || today);
  }, []);

  useEffect(() => {
    if (!allowed) return;
    (async () => {
      try {
        setEmployees(await fetchOvertimeEmployees());
      } catch (e) {
        toast.error(getApiErrorMessage(e));
        setEmployees([]);
      }
    })();
  }, [allowed]);

  const amount =
    Number(hours) > 0 && Number(ratePerHour) >= 0
      ? Number(hours) * Number(ratePerHour)
      : 0;

  const canSubmit =
    !saving &&
    !!employeeId &&
    !!overtimeDate &&
    Number(hours) > 0 &&
    ratePerHour !== '' &&
    Number(ratePerHour) >= 0;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) {
      toast.error('Select employee and enter hours and rate');
      return;
    }
    setSaving(true);
    try {
      await createOvertime({
        employeeId,
        overtimeDate,
        hours: Number(hours),
        ratePerHour: Number(ratePerHour),
        notes: notes.trim() || undefined,
      });
      toast.success('Overtime recorded');
      router.push('/admin/salary/overtime');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (!allowed) {
    return (
      <PageHeader title="Access denied" subtitle="You do not have permission" />
    );
  }

  return (
    <>
      <PageHeader
        title="Add overtime"
        subtitle="Record overtime hours against an employee"
        actions={<BackButton href="/admin/salary/overtime" />}
      />

      <Form autoComplete="off" onSubmit={submit}>
        <div className="d-flex flex-column gap-3 mb-3">
          <div>
            <Form.Label>Employee</Form.Label>
            <SearchableSelect
              value={employeeId}
              onChange={setEmployeeId}
              placeholder="Select employee"
              searchPlaceholder="Search by name or code"
              emptyMessage="No employees found"
              options={employees.map((emp) => ({
                value: emp.id,
                label: `${emp.name} (${emp.employeeCode})`,
                searchText: `${emp.name} ${emp.employeeCode}`,
              }))}
            />
          </div>
          <div>
            <Form.Label>Overtime date</Form.Label>
            <Form.Control
              type="date"
              required
              value={overtimeDate}
              onChange={(e) => setOvertimeDate(e.target.value)}
            />
          </div>
          <div>
            <Form.Label>Hours</Form.Label>
            <Form.Control
              type="number"
              min={0.01}
              max={24}
              step="0.01"
              required
              value={hours}
              onChange={(e) => setHours(e.target.value)}
              placeholder="e.g. 2.5"
            />
          </div>
          <div>
            <Form.Label>Rate per hour</Form.Label>
            <Form.Control
              type="number"
              min={0}
              step="0.01"
              required
              value={ratePerHour}
              onChange={(e) => setRatePerHour(e.target.value)}
              placeholder="0.00"
            />
          </div>
          <div>
            <Form.Label>Payment amount</Form.Label>
            <Form.Control readOnly value={formatMoney(amount)} />
            <Form.Text muted>Hours × rate per hour</Form.Text>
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
          <Button type="submit" disabled={!canSubmit}>
            {saving ? 'Saving…' : 'Add overtime'}
          </Button>
          <Button
            type="button"
            variant="outline-secondary"
            onClick={() => router.push('/admin/salary/overtime')}
          >
            Back
          </Button>
        </div>
      </Form>
    </>
  );
}
