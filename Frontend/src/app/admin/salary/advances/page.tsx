'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Button, Form } from 'react-bootstrap';
import { toast } from 'react-toastify';
import { format } from 'date-fns';
import { PageHeader } from '@/components/ui/PageHeader';
import { DataTable } from '@/components/ui/DataTable';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import {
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
  const [deleting, setDeleting] = useState<SalaryAdvance | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);
  const [employeeIdInput, setEmployeeIdInput] = useState(0);
  const [yearInput, setYearInput] = useState(0);
  const [monthInput, setMonthInput] = useState(0);
  const [employeeId, setEmployeeId] = useState(0);
  const [year, setYear] = useState(0);
  const [month, setMonth] = useState(0);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth() + 1;
    setYearInput((v) => v || y);
    setMonthInput((v) => v || m);
    setYear((v) => v || y);
    setMonth((v) => v || m);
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
        subtitle="View recorded salary advances"
        actions={
          <Link href="/admin/salary/advances/new" className="btn btn-primary">
            <i className="bi bi-plus-lg me-1" />
            Add advance
          </Link>
        }
      />

      <Form autoComplete="off"
        className="row g-2 mb-3 align-items-end"
        onSubmit={(e) => {
          e.preventDefault();
          setYear(yearInput);
          setMonth(monthInput);
          setEmployeeId(employeeIdInput);
        }}
      >
        <div className="col-md-3">
          <Form.Label>Employee</Form.Label>
          <Form.Select
            value={employeeIdInput}
            onChange={(e) => setEmployeeIdInput(Number(e.target.value))}
          >
            <option value={0}>All employees</option>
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
            value={yearInput || ''}
            onChange={(e) => setYearInput(Number(e.target.value))}
          />
        </div>
        <div className="col-md-3">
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
        </div>
        <div className="col-md-2">
          <Button type="submit" className="w-100">
            <i className="bi bi-search me-1" />
            Search
          </Button>
        </div>
      </Form>

      <div className="text-muted small mb-3">
        {month ? MONTHS[month - 1] : '…'} {year || ''}
        {employeeId
          ? ` · ${employees.find((e) => e.id === employeeId)?.name ?? 'Employee'}`
          : ' · All employees'}
        {` · ${rows.length} advance${rows.length === 1 ? '' : 's'}`}
      </div>

      {loading ? (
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
