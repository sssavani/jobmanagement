'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Button, Form } from 'react-bootstrap';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { DataTable } from '@/components/ui/DataTable';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import {
  bulkMarkAttendance,
  ensureDayAttendance,
  fetchAttendance,
  fetchAttendanceEmployees,
} from '@/lib/api/salary';
import type { Attendance, Employee } from '@/types';
import { AttendanceStatus } from '@/types';
import { getApiErrorMessage } from '@/lib/errors';
import { useAuth } from '@/contexts/AuthContext';

export default function AttendancePage() {
  const { isSuperAdmin } = useAuth();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [marks, setMarks] = useState<Attendance[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<AttendanceStatus | null>(null);
  const [dateInput, setDateInput] = useState('');
  const [nameInput, setNameInput] = useState('');
  const [date, setDate] = useState('');
  const [employeeName, setEmployeeName] = useState('');
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  const attendanceByEmployeeId = useMemo(() => {
    const map = new Map<number, Attendance>();
    for (const mark of marks) {
      map.set(mark.employeeId, mark);
    }
    return map;
  }, [marks]);

  const filteredEmployees = useMemo(() => {
    const q = employeeName.trim().toLowerCase();
    if (!q) return employees;
    return employees.filter(
      (e) =>
        e.name.toLowerCase().includes(q) ||
        e.employeeCode.toLowerCase().includes(q),
    );
  }, [employees, employeeName]);

  useEffect(() => {
    const today = new Date().toISOString().slice(0, 10);
    setDateInput((prev) => prev || today);
    setDate((prev) => prev || today);
  }, []);

  const load = useCallback(async () => {
    if (!isSuperAdmin || !date) return;
    setLoading(true);
    try {
      const [emps] = await Promise.all([
        fetchAttendanceEmployees(),
        ensureDayAttendance(date),
      ]);
      setEmployees(emps);
      setMarks(
        await fetchAttendance({
          from: date,
          to: date,
        }),
      );
      setSelectedIds([]);
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [date, isSuperAdmin]);

  useEffect(() => {
    load();
  }, [load]);

  const toggleEmployee = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const toggleAll = () => {
    const visibleIds = filteredEmployees.map((e) => e.id);
    const allVisibleSelected =
      visibleIds.length > 0 &&
      visibleIds.every((id) => selectedIds.includes(id));
    if (allVisibleSelected) {
      setSelectedIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setSelectedIds((prev) => [...new Set([...prev, ...visibleIds])]);
    }
  };

  const allVisibleSelected =
    filteredEmployees.length > 0 &&
    filteredEmployees.every((e) => selectedIds.includes(e.id));

  const applyMark = async (status: AttendanceStatus) => {
    if (!selectedIds.length) {
      toast.error('Select at least one employee');
      return;
    }
    setSaving(status);
    try {
      await bulkMarkAttendance({
        date,
        status,
        employeeIds: selectedIds,
      });
      toast.success(
        `Marked ${selectedIds.length} employee(s) as ${status
          .replace(/_/g, ' ')
          .toLowerCase()}`,
      );
      setSelectedIds([]);
      setMarks(
        await fetchAttendance({
          from: date,
          to: date,
        }),
      );
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(null);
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
        title="Attendance"
        subtitle="Defaults to absent. Mark employees present or half day absent (counts as half a day's salary)."
      />

      <Form autoComplete="off"
        className="row g-3 mb-3 align-items-end"
        onSubmit={(e) => {
          e.preventDefault();
          setDate(dateInput);
          setEmployeeName(nameInput.trim());
        }}
      >
        <div className="col-md-3">
          <Form.Label>Date</Form.Label>
          <Form.Control
            type="date"
            required
            value={dateInput}
            onChange={(e) => setDateInput(e.target.value)}
          />
        </div>
        <div className="col-md-4">
          <Form.Label>Employee name</Form.Label>
          <Form.Control
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            placeholder="Filter by name or code"
          />
        </div>
        <div className="col-md-2">
          <Button type="submit" className="w-100">
            <i className="bi bi-search me-1" />
            Search
          </Button>
        </div>
      </Form>

      <div className="d-flex flex-wrap gap-2 align-items-center justify-content-between mb-3">
        <div className="text-muted small">
          {filteredEmployees.length}
          {employeeName.trim() ? ` of ${employees.length}` : ''} employees
          {selectedIds.length ? ` · ${selectedIds.length} selected` : ''}
        </div>
        <div className="d-flex flex-wrap gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline-secondary"
            onClick={toggleAll}
            disabled={!filteredEmployees.length || loading}
          >
            {allVisibleSelected ? 'Clear all' : 'Select all'}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="success"
            onClick={() => applyMark(AttendanceStatus.PRESENT)}
            disabled={!!saving || !selectedIds.length || !date}
          >
            {saving === AttendanceStatus.PRESENT
              ? 'Saving…'
              : 'Mark Present'}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="primary"
            style={{
              backgroundColor: '#0d6efd',
              borderColor: '#0d6efd',
              color: '#ffffff',
            }}
            onClick={() => applyMark(AttendanceStatus.HALF_DAY_ABSENT)}
            disabled={!!saving || !selectedIds.length || !date}
          >
            {saving === AttendanceStatus.HALF_DAY_ABSENT
              ? 'Saving…'
              : 'Half Day'}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline-danger"
            onClick={() => applyMark(AttendanceStatus.ABSENT)}
            disabled={!!saving || !selectedIds.length || !date}
          >
            {saving === AttendanceStatus.ABSENT ? 'Saving…' : 'Mark Absent'}
          </Button>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : (
        <DataTable
          rows={filteredEmployees}
          rowKey={(r) => r.id}
          emptyTitle="No employees found"
          columns={[
            {
              key: 'select',
              header: '',
              render: (r) => (
                <Form.Check
                  type="checkbox"
                  id={`att-emp-${r.id}`}
                  checked={selectedIds.includes(r.id)}
                  onChange={() => toggleEmployee(r.id)}
                  onClick={(e) => e.stopPropagation()}
                />
              ),
            },
            {
              key: 'code',
              header: 'Code',
              render: (r) => r.employeeCode,
            },
            {
              key: 'name',
              header: 'Name',
              render: (r) => r.name,
            },
            {
              key: 'attendance',
              header: 'Attendance',
              render: (r) => {
                const mark = attendanceByEmployeeId.get(r.id);
                return (
                  <StatusBadge
                    status={mark?.status ?? AttendanceStatus.ABSENT}
                  />
                );
              },
            },
          ]}
        />
      )}
    </>
  );
}
