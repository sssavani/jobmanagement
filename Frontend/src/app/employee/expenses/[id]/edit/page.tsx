'use client';

import { Suspense, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { BackButton } from '@/components/ui/BackButton';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { ExpenseForm } from '@/components/forms/ExpenseForm';
import {
  fetchMyExpense,
  updateMyExpense,
  uploadMyExpenseBill,
} from '@/lib/api/expenses';
import { useAuth } from '@/contexts/AuthContext';
import type { ExpenseFormValues } from '@/lib/schemas/expense';
import type { Expense } from '@/types';
import { ExpenseStatus } from '@/types';
import { getApiErrorMessage } from '@/lib/errors';

export default function EditMyExpensePage() {
  return (
    <Suspense fallback={<LoadingSpinner />}>
      <EditMyExpenseContent />
    </Suspense>
  );
}

function EditMyExpenseContent() {
  const router = useRouter();
  const params = useParams();
  const { user } = useAuth();
  const id = Number(params.id);
  const [expense, setExpense] = useState<Expense | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    (async () => {
      try {
        const data = await fetchMyExpense(id);
        if (
          data.status === ExpenseStatus.APPROVED ||
          data.status === ExpenseStatus.REJECTED ||
          data.status === ExpenseStatus.SETTLED
        ) {
          toast.error('This expense can no longer be edited');
          router.push(`/employee/expenses/${id}`);
          return;
        }
        setExpense(data);
      } catch (e) {
        toast.error(getApiErrorMessage(e));
        router.push('/employee/expenses');
      } finally {
        setLoading(false);
      }
    })();
  }, [id, router]);

  const onSubmit = async (values: ExpenseFormValues, billFile: File | null) => {
    try {
      await updateMyExpense(id, {
        title: values.title,
        expenseDate: values.expenseDate,
        summary: values.summary || undefined,
        category: values.category,
        expenseAmount: values.expenseAmount,
        jobId: values.jobId || null,
      });
      if (billFile) {
        await uploadMyExpenseBill(id, billFile);
      }
      toast.success('Expense updated');
      router.push(`/employee/expenses/${id}`);
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    }
  };

  if (loading || !expense || !user) return <LoadingSpinner />;

  return (
    <>
      <PageHeader
        title="Edit expense"
        subtitle={expense.title}
        actions={<BackButton href={`/employee/expenses/${id}`} />}
      />
      <ExpenseForm
        isEdit
        hideEmployee
        billFileName={expense.billFileName}
        initialValues={{
          title: expense.title,
          expenseDate: expense.expenseDate?.slice(0, 10) ?? '',
          summary: expense.summary ?? '',
          category: expense.category ?? 'OTHER',
          expenseAmount: Number(expense.expenseAmount),
          employeeId: user.id,
          jobId: expense.jobId ?? null,
          status: expense.status,
        }}
        onSubmit={onSubmit}
        onCancel={() => router.push(`/employee/expenses/${id}`)}
      />
    </>
  );
}
