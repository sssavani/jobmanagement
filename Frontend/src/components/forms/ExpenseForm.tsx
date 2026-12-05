'use client';

import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button, Card, Form } from 'react-bootstrap';
import {
  adminExpenseSchema,
  expenseSchema,
  type ExpenseFormValues,
} from '@/lib/schemas/expense';
import { fetchEmployees } from '@/lib/api/employees';
import { fetchExpenseCategories } from '@/lib/api/expenseCategories';
import { fetchMyWork } from '@/lib/api/employeeWork';
import { fetchJobs } from '@/lib/api/jobs';
import {
  ExpenseStatus,
  type Employee,
  type ExpenseCategoryMaster,
  type Job,
} from '@/types';

type ExpenseFormProps = {
  initialValues?: Partial<ExpenseFormValues>;
  isEdit?: boolean;
  billFileName?: string | null;
  /** When true, expense belongs to logged-in employee (no employee field). */
  hideEmployee?: boolean;
  onSubmit: (values: ExpenseFormValues, billFile: File | null) => Promise<void>;
  onCancel: () => void;
};

const ADMIN_STATUSES = Object.values(ExpenseStatus);

export function ExpenseForm({
  initialValues,
  isEdit = false,
  billFileName,
  hideEmployee = false,
  onSubmit,
  onCancel,
}: ExpenseFormProps) {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [categories, setCategories] = useState<ExpenseCategoryMaster[]>([]);
  const [billFile, setBillFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const showEmployeeField = isEdit && !hideEmployee;

  const form = useForm<ExpenseFormValues>({
    resolver: zodResolver(showEmployeeField ? adminExpenseSchema : expenseSchema),
    defaultValues: {
      title: '',
      expenseDate: '',
      summary: '',
      category: '',
      expenseAmount: 0,
      employeeId: undefined,
      jobId: null,
      status: ExpenseStatus.PENDING,
      ...initialValues,
    },
  });

  useEffect(() => {
    if (!initialValues?.expenseDate) {
      form.setValue('expenseDate', new Date().toISOString().slice(0, 10));
    }
  }, [form, initialValues?.expenseDate]);

  useEffect(() => {
    (async () => {
      try {
        const cats = await fetchExpenseCategories(true);
        setCategories(cats);
        if (!initialValues?.category && cats.length) {
          const other = cats.find((c) => c.code === 'OTHER') ?? cats[0];
          form.setValue('category', other.code);
        }
      } catch {
        setCategories([]);
      }
    })();
  }, [form, initialValues?.category]);

  useEffect(() => {
    (async () => {
      try {
        if (hideEmployee) {
          const tasks = await fetchMyWork();
          const byId = new Map<number, Job>();
          for (const task of tasks) {
            if (task.job?.id) byId.set(task.job.id, task.job);
          }
          setEmployees([]);
          setJobs([...byId.values()]);
          return;
        }
        const [empRes, jobRes] = await Promise.all([
          showEmployeeField
            ? fetchEmployees({ page: 1, limit: 100, status: 'ACTIVE' })
            : Promise.resolve({ data: [] as Employee[] }),
          fetchJobs({
            page: 1,
            limit: 100,
            sortBy: 'createdAt',
            sortOrder: 'DESC',
          }),
        ]);
        setEmployees(empRes.data);
        setJobs(jobRes.data);
      } catch {
        setEmployees([]);
        setJobs([]);
      }
    })();
  }, [hideEmployee, showEmployeeField]);

  const save = async (values: ExpenseFormValues) => {
    setSaving(true);
    try {
      await onSubmit(values, billFile);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="border-0 shadow-sm">
      <Card.Body>
        <Form onSubmit={form.handleSubmit(save)}>
          <div className="row g-3">
            <div className="col-md-6">
              <Form.Label>Title</Form.Label>
              <Form.Control
                {...form.register('title')}
                isInvalid={!!form.formState.errors.title}
              />
              <Form.Control.Feedback type="invalid">
                {form.formState.errors.title?.message}
              </Form.Control.Feedback>
            </div>
            <div className="col-md-6">
              <Form.Label>Date</Form.Label>
              <Form.Control
                type="date"
                {...form.register('expenseDate')}
                isInvalid={!!form.formState.errors.expenseDate}
              />
              <Form.Control.Feedback type="invalid">
                {form.formState.errors.expenseDate?.message}
              </Form.Control.Feedback>
            </div>
            <div className="col-md-6">
              <Form.Label>Category</Form.Label>
              <Form.Select
                {...form.register('category')}
                isInvalid={!!form.formState.errors.category}
              >
                <option value="">Select category</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.code}>
                    {c.name}
                  </option>
                ))}
              </Form.Select>
              <Form.Control.Feedback type="invalid">
                {form.formState.errors.category?.message}
              </Form.Control.Feedback>
            </div>
            {showEmployeeField ? (
              <div className="col-md-6">
                <Form.Label>Employee</Form.Label>
                <Form.Select
                  {...form.register('employeeId', { valueAsNumber: true })}
                  isInvalid={!!form.formState.errors.employeeId}
                >
                  <option value={0}>Select employee</option>
                  {employees.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.name} ({e.employeeCode})
                    </option>
                  ))}
                </Form.Select>
                <Form.Control.Feedback type="invalid">
                  {form.formState.errors.employeeId?.message}
                </Form.Control.Feedback>
              </div>
            ) : null}
            <div className="col-md-6">
              <Form.Label>Job (optional)</Form.Label>
              <Form.Select
                {...form.register('jobId', {
                  setValueAs: (v) =>
                    v === '' || v === null || v === undefined || Number(v) === 0
                      ? null
                      : Number(v),
                })}
              >
                <option value={0}>No job link</option>
                {jobs.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.jobNumber} — {j.title}
                  </option>
                ))}
              </Form.Select>
            </div>
            {isEdit && !hideEmployee ? (
              <div className="col-md-6">
                <Form.Label>Status</Form.Label>
                <Form.Select {...form.register('status')}>
                  {ADMIN_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s.replace(/_/g, ' ')}
                    </option>
                  ))}
                </Form.Select>
              </div>
            ) : null}
            <div className="col-12">
              <Form.Label>Expense summary</Form.Label>
              <Form.Control as="textarea" rows={3} {...form.register('summary')} />
            </div>
            <div className="col-md-6">
              <Form.Label>Expense amount</Form.Label>
              <Form.Control
                type="number"
                step="0.01"
                min={0}
                {...form.register('expenseAmount', { valueAsNumber: true })}
                isInvalid={!!form.formState.errors.expenseAmount}
              />
              <Form.Control.Feedback type="invalid">
                {form.formState.errors.expenseAmount?.message}
              </Form.Control.Feedback>
            </div>
            <div className="col-md-6">
              <Form.Label>Receipt upload</Form.Label>
              <Form.Control
                type="file"
                accept="image/*,.pdf"
                onChange={(e) => {
                  const input = e.target as HTMLInputElement;
                  setBillFile(input.files?.[0] ?? null);
                }}
              />
              {billFileName ? (
                <Form.Text className="text-muted">
                  Current: {billFileName}
                </Form.Text>
              ) : null}
            </div>
          </div>
          <div className="d-flex gap-2 mt-4">
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Create expense'}
            </Button>
            <Button type="button" variant="outline-secondary" onClick={onCancel}>
              Cancel
            </Button>
          </div>
        </Form>
      </Card.Body>
    </Card>
  );
}
