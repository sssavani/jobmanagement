'use client';

import { useRouter } from 'next/navigation';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { BackButton } from '@/components/ui/BackButton';
import { ExpenseForm } from '@/components/forms/ExpenseForm';
import { createMyExpense, uploadMyExpenseBill } from '@/lib/api/expenses';
import { useAuth } from '@/contexts/AuthContext';
import type { ExpenseFormValues } from '@/lib/schemas/expense';
import { getApiErrorMessage } from '@/lib/errors';

export default function NewMyExpensePage() {
  const router = useRouter();
  const { user } = useAuth();

  const onSubmit = async (values: ExpenseFormValues, billFile: File | null) => {
    try {
      const created = await createMyExpense({
        title: values.title,
        expenseDate: values.expenseDate,
        summary: values.summary || undefined,
        category: values.category,
        expenseAmount: values.expenseAmount,
        jobId: values.jobId || undefined,
      });
      if (billFile) {
        await uploadMyExpenseBill(created.id, billFile);
      }
      toast.success('Expense submitted');
      router.push('/employee/expenses');
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    }
  };

  if (!user) return null;

  return (
    <>
      <PageHeader
        title="Add expense"
        subtitle="Expense is saved to your account automatically"
        actions={<BackButton href="/employee/expenses" />}
      />
      <ExpenseForm
        hideEmployee
        onSubmit={onSubmit}
        onCancel={() => router.push('/employee/expenses')}
      />
    </>
  );
}
