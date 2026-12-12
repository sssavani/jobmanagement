'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button, Form } from 'react-bootstrap';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { BackButton } from '@/components/ui/BackButton';
import { SearchableSelect } from '@/components/forms/SearchableSelect';
import {
  createSalaryAdvance,
  fetchAttendanceEmployees,
} from '@/lib/api/salary';
import type { Employee } from '@/types';
import { getApiErrorMessage } from '@/lib/errors';
import { useAuth } from '@/contexts/AuthContext';

export default function NewSalaryAdvancePage() {
  const { isSuperAdmin } = useAuth();
  const router = useRouter();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [saving, setSaving] = useState(false);
  const [employeeId, setEmployeeId] = useState(0);
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [advanceDate, setAdvanceDate] = useState('');

  useEffect(() => {
    setAdvanceDate((prev) => prev || new Date().toISOString().slice(0, 10));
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

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!employeeId || !amount || !advanceDate) {
      toast.error('Select employee and enter advance details');
      return;
    }
    setSaving(true);
    try {
      await createSalaryAdvance({
        employeeId,
        amount: Number(amount),
        description: description.trim() || undefined,
        advanceDate,
      });
      toast.success('Advance recorded');
      router.push('/admin/salary/advances');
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
        title="Add advance"
        subtitle="Add advance amount with description for an employee"
        actions={<BackButton href="/admin/salary/advances" />}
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
            <Form.Label>Advance date</Form.Label>
            <Form.Control
              type="date"
              required
              value={advanceDate}
              onChange={(e) => setAdvanceDate(e.target.value)}
            />
          </div>
          <div>
            <Form.Label>Amount</Form.Label>
            <Form.Control
              type="number"
              min={0.01}
              step="0.01"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
            />
          </div>
          <div>
            <Form.Label>Description</Form.Label>
            <Form.Control
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional"
            />
          </div>
        </div>

        <div className="d-flex flex-wrap gap-2">
          <Button
            type="submit"
            disabled={saving || !employeeId || !amount || !advanceDate}
          >
            {saving ? 'Saving…' : 'Add advance'}
          </Button>
          <Button
            type="button"
            variant="outline-secondary"
            onClick={() => router.push('/admin/salary/advances')}
          >
            Back
          </Button>
        </div>
      </Form>
    </>
  );
}
