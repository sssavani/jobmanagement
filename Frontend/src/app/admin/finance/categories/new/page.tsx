'use client';

import { useRouter } from 'next/navigation';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { BackButton } from '@/components/ui/BackButton';
import { ExpenseCategoryForm } from '@/components/forms/ExpenseCategoryForm';
import { createExpenseCategory } from '@/lib/api/expenseCategories';
import type { ExpenseCategoryFormValues } from '@/lib/schemas/expenseCategory';
import { getApiErrorMessage } from '@/lib/errors';

export default function NewExpenseCategoryPage() {
  const router = useRouter();

  const onSubmit = async (values: ExpenseCategoryFormValues) => {
    try {
      await createExpenseCategory(values);
      toast.success('Category created');
      router.push('/admin/finance/categories');
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    }
  };

  return (
    <>
      <PageHeader
        title="Add expense category"
        subtitle="Add a new category for expenses"
        actions={<BackButton href="/admin/finance/categories" />}
      />
      <ExpenseCategoryForm
        onSubmit={onSubmit}
        onCancel={() => router.push('/admin/finance/categories')}
      />
    </>
  );
}
