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
import { SearchableSelect } from '@/components/forms/SearchableSelect';
import {
  deleteOvertime,
  fetchOvertime,
  fetchOvertimeEmployees,
} from '@/lib/api/overtime';
import type { Employee, Overtime, OvertimeListResponse } from '@/types';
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

const EMPTY: OvertimeListResponse = {
  summary: { count: 0, totalHours: 0, totalAmount: 0 },
  rows: [],
};

export default function OvertimeHoursPaymentPage() {
  const { can } = useAuth();
  const allowed = can('salary.overtime.view');
  const canAdd = can('salary.overtime.add');
  const canDelete = can('salary.overtime.delete');
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [data, setData] = useState<OvertimeListResponse>(EMPTY);
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState<Overtime | null>(null);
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

  const load = useCallback(async () => {
    if (!allowed || !year || !month) return;
    setLoading(true);
    try {
      setData(
        await fetchOvertime({
          year,
          month,
          employeeId: employeeId || undefined,
        }),
      );
    } catch (e) {
      toast.error(getApiErrorMessage(e));
      setData(EMPTY);
    } finally {
      setLoading(false);
    }
  }, [year, month, employeeId, allowed]);

  useEffect(() => {
    if (!ready) return;
    load();
  }, [ready, load]);

  const confirmDelete = async () => {
    if (!deleting) return;
    setDeletingBusy(true);
    try {
      await deleteOvertime(deleting.id);
      toast.success('Overtime deleted');
      setDeleting(null);
      await load();
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    } finally {
      setDeletingBusy(false);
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
        title="Overtime – hours & payment"
        subtitle="Overtime hours and payment amount per employee"
        actions={
          canAdd ? (
            <Link href="/admin/salary/overtime/new" className="btn btn-primary">
              <i className="bi bi-plus-lg me-1" />
              Add overtime
            </Link>
          ) : null
        }
      />

      <Form
        autoComplete="off"
        className="row g-2 mb-3 align-items-end"
        onSubmit={(e) => {
          e.preventDefault();
          setYear(yearInput);
          setMonth(monthInput);
          setEmployeeId(employeeIdInput);
        }}
      >
        <div className="col-md-4">
          <Form.Label>Employee</Form.Label>
          <SearchableSelect
            value={employeeIdInput}
            onChange={setEmployeeIdInput}
            placeholder="All employees"
            searchPlaceholder="Search by name or code"
            emptyMessage="No employees found"
            options={[
              { value: 0, label: 'All employees' },
              ...employees.map((emp) => ({
                value: emp.id,
                label: `${emp.name} (${emp.employeeCode})`,
                searchText: `${emp.name} ${emp.employeeCode}`,
              })),
            ]}
          />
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
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : (
        <DataTable
          rows={data.rows}
          rowKey={(r) => r.id}
          emptyTitle="No overtime found"
          columns={[
            {
              key: 'date',
              header: 'Date',
              render: (r) =>
                r.overtimeDate
                  ? format(new Date(r.overtimeDate), 'dd MMM yyyy')
                  : '—',
            },
            {
              key: 'emp',
              header: 'Employee',
              render: (r) =>
                `${r.employee?.name ?? r.employeeId} (${r.employee?.employeeCode ?? '—'})`,
            },
            {
              key: 'hours',
              header: 'Hours',
              render: (r) => Number(r.hours),
            },
            {
              key: 'rate',
              header: 'Rate / hour',
              render: (r) => formatMoney(r.ratePerHour),
            },
            {
              key: 'amount',
              header: 'Payment',
              render: (r) => formatMoney(r.amount),
            },
            {
              key: 'notes',
              header: 'Notes',
              render: (r) => r.notes || '—',
            },
            {
              key: 'actions',
              header: '',
              render: (r) =>
                canDelete ? (
                  <Button
                    size="sm"
                    variant="outline-danger"
                    onClick={() => setDeleting(r)}
                  >
                    Delete
                  </Button>
                ) : null,
            },
          ]}
        />
      )}

      <ConfirmModal
        show={!!deleting}
        title="Delete overtime"
        message="Delete this overtime entry?"
        confirmLabel="Delete"
        loading={deletingBusy}
        onConfirm={confirmDelete}
        onHide={() => setDeleting(null)}
      />
    </>
  );
}
