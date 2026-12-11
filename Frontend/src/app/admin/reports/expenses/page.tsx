'use client';

import { useCallback, useEffect, useState } from 'react';
import { Button, Col, Form, Row } from 'react-bootstrap';
import { toast } from 'react-toastify';
import { format } from 'date-fns';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatCard } from '@/components/ui/StatCard';
import { DataTable } from '@/components/ui/DataTable';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { fetchExpenseReport } from '@/lib/api/reports';
import { fetchEmployees } from '@/lib/api/employees';
import { fetchExpenseCategories } from '@/lib/api/expenseCategories';
import type {
  Employee,
  ExpenseCategoryMaster,
  ExpenseReportResponse,
} from '@/types';
import { ExpenseStatus } from '@/types';
import { getApiErrorMessage } from '@/lib/errors';
import { formatCategory, formatMoney } from '@/lib/format';

export default function ExpenseReportPage() {
  const [data, setData] = useState<ExpenseReportResponse | null>(null);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [categories, setCategories] = useState<ExpenseCategoryMaster[]>([]);
  const [loading, setLoading] = useState(true);
  const [fromInput, setFromInput] = useState('');
  const [toInput, setToInput] = useState('');
  const [statusInput, setStatusInput] = useState('');
  const [employeeIdInput, setEmployeeIdInput] = useState(0);
  const [categoryInput, setCategoryInput] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [status, setStatus] = useState('');
  const [employeeId, setEmployeeId] = useState(0);
  const [category, setCategory] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setData(
        await fetchExpenseReport({
          from: from || undefined,
          to: to || undefined,
          status: status || undefined,
          employeeId: employeeId || undefined,
          category: category || undefined,
        }),
      );
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [from, to, status, employeeId, category]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    (async () => {
      try {
        const [emps, cats] = await Promise.all([
          fetchEmployees({ page: 1, limit: 100, status: 'ACTIVE' }),
          fetchExpenseCategories(true),
        ]);
        setEmployees(emps.data);
        setCategories(cats);
      } catch {
        setEmployees([]);
        setCategories([]);
      }
    })();
  }, []);

  return (
    <>
      <PageHeader title="Expense report" subtitle="Expenses by status, category, and employee" />

      <Form autoComplete="off"
        className="row g-3 mb-3 align-items-end"
        onSubmit={(e) => {
          e.preventDefault();
          setFrom(fromInput);
          setTo(toInput);
          setStatus(statusInput);
          setEmployeeId(employeeIdInput);
          setCategory(categoryInput);
        }}
      >
        <Col md={2}>
          <Form.Label>From</Form.Label>
          <Form.Control
            type="date"
            value={fromInput}
            onChange={(e) => setFromInput(e.target.value)}
          />
        </Col>
        <Col md={2}>
          <Form.Label>To</Form.Label>
          <Form.Control
            type="date"
            value={toInput}
            onChange={(e) => setToInput(e.target.value)}
          />
        </Col>
        <Col md={2}>
          <Form.Label>Employee</Form.Label>
          <Form.Select
            value={employeeIdInput}
            onChange={(e) => setEmployeeIdInput(Number(e.target.value))}
          >
            <option value={0}>All employees</option>
            {employees.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name} ({e.employeeCode})
              </option>
            ))}
          </Form.Select>
        </Col>
        <Col md={2}>
          <Form.Label>Status</Form.Label>
          <Form.Select
            value={statusInput}
            onChange={(e) => setStatusInput(e.target.value)}
          >
            <option value="">All statuses</option>
            {Object.values(ExpenseStatus).map((s) => (
              <option key={s} value={s}>
                {s.replace(/_/g, ' ')}
              </option>
            ))}
          </Form.Select>
        </Col>
        <Col md={2}>
          <Form.Label>Category</Form.Label>
          <Form.Select
            value={categoryInput}
            onChange={(e) => setCategoryInput(e.target.value)}
          >
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.code}>
                {c.name}
              </option>
            ))}
          </Form.Select>
        </Col>
        <Col md={2}>
          <Button type="submit" className="w-100">
            <i className="bi bi-search me-1" />
            Search
          </Button>
        </Col>
      </Form>

      {loading || !data ? (
        <LoadingSpinner />
      ) : (
        <>
          <Row className="g-3 mb-4">
            <Col md={3}>
              <StatCard title="Expenses" value={data.summary.total} icon="bi-receipt" />
            </Col>
            <Col md={3}>
              <StatCard
                title="Total amount"
                value={formatMoney(data.summary.totalAmount)}
                icon="bi-currency-rupee"
              />
            </Col>
            {data.summary.byStatus
              .filter((s) => s.count > 0)
              .slice(0, 2)
              .map((s) => (
                <Col md={3} key={s.status}>
                  <StatCard
                    title={s.status.replace(/_/g, ' ')}
                    value={formatMoney(s.amount)}
                    icon="bi-cash"
                  />
                </Col>
              ))}
          </Row>

          {data.summary.byCategory.length ? (
            <div className="mb-4">
              <h2 className="h6 mb-2">By category</h2>
              <DataTable
                rows={data.summary.byCategory}
                rowKey={(r) => r.category}
                columns={[
                  {
                    key: 'cat',
                    header: 'Category',
                    render: (r) => formatCategory(r.category),
                  },
                  { key: 'count', header: 'Count', render: (r) => r.count },
                  {
                    key: 'amount',
                    header: 'Amount',
                    render: (r) => formatMoney(r.amount),
                  },
                ]}
              />
            </div>
          ) : null}

          <h2 className="h6 mb-2">Expense details</h2>
          <DataTable
            rows={data.rows}
            rowKey={(r) => r.id}
            emptyTitle="No expenses found for these filters"
            columns={[
              {
                key: 'date',
                header: 'Date',
                render: (r) =>
                  r.expenseDate
                    ? format(new Date(r.expenseDate), 'dd MMM yyyy')
                    : '—',
              },
              { key: 'title', header: 'Title', render: (r) => r.title },
              {
                key: 'emp',
                header: 'Employee',
                render: (r) =>
                  `${r.employeeName ?? '—'} (${r.employeeCode ?? '—'})`,
              },
              {
                key: 'cat',
                header: 'Category',
                render: (r) => formatCategory(r.category),
              },
              {
                key: 'amount',
                header: 'Amount',
                render: (r) => formatMoney(r.expenseAmount),
              },
              {
                key: 'status',
                header: 'Status',
                render: (r) => <StatusBadge status={r.status} />,
              },
              {
                key: 'job',
                header: 'Job',
                render: (r) => r.jobNumber ?? '—',
              },
            ]}
          />
        </>
      )}
    </>
  );
}
