'use client';

import { Suspense, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { BackButton } from '@/components/ui/BackButton';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { ExpenseForm } from '@/components/forms/ExpenseForm';
import {
  fetchExpense,
  updateExpense,
  uploadExpenseBill,
} from '@/lib/api/expenses';
import type { ExpenseFormValues } from '@/lib/schemas/expense';
import type { Expense } from '@/types';
import { getApiErrorMessage } from '@/lib/errors';

export default function EditExpensePage() {
  return (
    <Suspense fallback={<LoadingSpinner />}>
      <EditExpenseContent />
    </Suspense>
  );
}

function EditExpenseContent() {
  const router = useRouter();
  const params = useParams();
  const id = Number(params.id);
  const [expense, setExpense] = useState<Expense | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    (async () => {
      try {
        setExpense(await fetchExpense(id));
      } catch (e) {
        toast.error(getApiErrorMessage(e));
        router.push('/admin/expenses');
      } finally {
        setLoading(false);
      }
    })();
  }, [id, router]);

  const onSubmit = async (values: ExpenseFormValues, billFile: File | null) => {
    try {
      const payload: Record<string, unknown> = {
        title: values.title,
        expenseDate: values.expenseDate,
        summary: values.summary || undefined,
        category: values.category,
        expenseAmount: values.expenseAmount,
        employeeId: values.employeeId,
        jobId: values.jobId || null,
        status: values.status,
      };
      await updateExpense(id, payload);
      if (billFile) {
        await uploadExpenseBill(id, billFile);
      }
      toast.success('Expense updated');
      router.push('/admin/expenses');
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    }
  };

  if (loading || !expense) return <LoadingSpinner />;

  return (
    <>
      <PageHeader
        title="Edit expense"
        subtitle={expense.title}
        actions={<BackButton href="/admin/expenses" />}
      />
      <ExpenseForm
        isEdit
        billFileName={expense.billFileName}
        initialValues={{
          title: expense.title,
          expenseDate: expense.expenseDate?.slice(0, 10) ?? '',
          summary: expense.summary ?? '',
          category: expense.category ?? 'OTHER',
          expenseAmount: Number(expense.expenseAmount),
          employeeId: expense.employeeId,
          jobId: expense.jobId ?? null,
          status: expense.status,
        }}
        onSubmit={onSubmit}
        onCancel={() => router.push('/admin/expenses')}
      />
    </>
  );
}
