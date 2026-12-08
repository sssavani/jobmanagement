'use client';

import { useRouter } from 'next/navigation';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { BackButton } from '@/components/ui/BackButton';
import { ExpenseForm } from '@/components/forms/ExpenseForm';
import { createExpense, uploadExpenseBill } from '@/lib/api/expenses';
import type { ExpenseFormValues } from '@/lib/schemas/expense';
import { getApiErrorMessage } from '@/lib/errors';

export default function NewExpensePage() {
  const router = useRouter();

  const onSubmit = async (values: ExpenseFormValues, billFile: File | null) => {
    try {
      if (!values.employeeId) {
        toast.error('Select an employee');
        return;
      }
      const created = await createExpense({
        title: values.title,
        expenseDate: values.expenseDate,
        summary: values.summary || undefined,
        category: values.category,
        expenseAmount: values.expenseAmount,
        employeeId: values.employeeId,
        jobId: values.jobId || undefined,
      });
      if (billFile) {
        await uploadExpenseBill(created.id, billFile);
      }
      toast.success('Expense created');
      router.push('/admin/expenses');
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    }
  };

  return (
    <>
      <PageHeader
        title="Add expense"
        subtitle="Add an expense for an employee"
        actions={<BackButton href="/admin/expenses" />}
      />
      <ExpenseForm
        onSubmit={onSubmit}
        onCancel={() => router.push('/admin/expenses')}
      />
    </>
  );
}
