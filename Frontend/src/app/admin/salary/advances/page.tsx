'use client';

import { useCallback, useEffect, useState } from 'react';
import { Button, Form } from 'react-bootstrap';
import { toast } from 'react-toastify';
import { format } from 'date-fns';
import { PageHeader } from '@/components/ui/PageHeader';
import { DataTable } from '@/components/ui/DataTable';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import {
  createSalaryAdvance,
  deleteSalaryAdvance,
  fetchAttendanceEmployees,
  fetchSalaryAdvances,
} from '@/lib/api/salary';
import type { Employee, SalaryAdvance } from '@/types';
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

export default function SalaryAdvancesPage() {
  const { isSuperAdmin } = useAuth();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [rows, setRows] = useState<SalaryAdvance[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<SalaryAdvance | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);
  const [employeeId, setEmployeeId] = useState(0);
  const [year, setYear] = useState(0);
  const [month, setMonth] = useState(0);
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [advanceDate, setAdvanceDate] = useState('');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const now = new Date();
    setYear((y) => y || now.getFullYear());
    setMonth((m) => m || now.getMonth() + 1);
    setAdvanceDate((prev) => prev || now.toISOString().slice(0, 10));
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
      setRows(
        await fetchSalaryAdvances({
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
    if (!ready) return;
    load();
  }, [ready, load]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!employeeId || !amount || !description.trim() || !advanceDate) {
      toast.error('Select employee and enter advance details');
      return;
    }
    setSaving(true);
    try {
      await createSalaryAdvance({
        employeeId,
        amount: Number(amount),
        description: description.trim(),
        advanceDate,
      });
      toast.success('Advance recorded');
      setAmount('');
      setDescription('');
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
      await deleteSalaryAdvance(deleting.id);
      toast.success('Advance deleted');
      setDeleting(null);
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
        title="Salary advance"
        subtitle="Record advance amount with description for an employee"
      />

      <Form onSubmit={submit}>
        <div className="row g-3 mb-3">
          <div className="col-md-4">
            <Form.Label>Employee</Form.Label>
            <Form.Select
              required
              value={employeeId}
              onChange={(e) => setEmployeeId(Number(e.target.value))}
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
              onChange={(e) => setYear(Number(e.target.value))}
            />
          </div>
          <div className="col-md-3">
            <Form.Label>Month</Form.Label>
            <Form.Select
              required
              value={month || 0}
              onChange={(e) => setMonth(Number(e.target.value))}
            >
              {MONTHS.map((name, idx) => (
                <option key={name} value={idx + 1}>
                  {name}
                </option>
              ))}
            </Form.Select>
          </div>
          <div className="col-md-3">
            <Form.Label>Advance date</Form.Label>
            <Form.Control
              type="date"
              required
              value={advanceDate}
              onChange={(e) => setAdvanceDate(e.target.value)}
            />
          </div>
          <div className="col-md-3">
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
          <div className="col-md-9">
            <Form.Label>Description</Form.Label>
            <Form.Control
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Reason for advance"
            />
          </div>
        </div>

        <div className="d-flex flex-wrap gap-2 align-items-center justify-content-between mb-3">
          <div className="text-muted small">
            {month ? MONTHS[month - 1] : '…'} {year || ''}
            {employeeId
              ? ` · ${employees.find((e) => e.id === employeeId)?.name ?? 'Employee'}`
              : ' · All employees'}
          </div>
          <Button
            type="submit"
            size="sm"
            disabled={
              saving ||
              !employeeId ||
              !amount ||
              !description.trim() ||
              !advanceDate
            }
          >
            {saving ? 'Saving…' : 'Record advance'}
          </Button>
        </div>
      </Form>

      {loading && !rows.length ? (
        <LoadingSpinner />
      ) : (
        <DataTable
          rows={rows}
          rowKey={(r) => r.id}
          emptyTitle="No advances found"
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
              key: 'description',
              header: 'Description',
              render: (r) => r.description || '—',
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
        title="Delete advance"
        message="Delete this salary advance?"
        confirmLabel="Delete"
        loading={deletingBusy}
        onConfirm={confirmDelete}
        onHide={() => setDeleting(null)}
      />
    </>
  );
}
