'use client';

import { Suspense, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { BackButton } from '@/components/ui/BackButton';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { ExpenseCategoryForm } from '@/components/forms/ExpenseCategoryForm';
import {
  fetchExpenseCategory,
  updateExpenseCategory,
} from '@/lib/api/expenseCategories';
import type { ExpenseCategoryFormValues } from '@/lib/schemas/expenseCategory';
import type { ExpenseCategoryMaster } from '@/types';
import { getApiErrorMessage } from '@/lib/errors';

export default function EditExpenseCategoryPage() {
  return (
    <Suspense fallback={<LoadingSpinner />}>
      <EditExpenseCategoryContent />
    </Suspense>
  );
}

function EditExpenseCategoryContent() {
  const router = useRouter();
  const params = useParams();
  const id = Number(params.id);
  const [row, setRow] = useState<ExpenseCategoryMaster | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    (async () => {
      try {
        setRow(await fetchExpenseCategory(id));
      } catch (e) {
        toast.error(getApiErrorMessage(e));
        router.push('/admin/finance/categories');
      } finally {
        setLoading(false);
      }
    })();
  }, [id, router]);

  const onSubmit = async (values: ExpenseCategoryFormValues) => {
    try {
      await updateExpenseCategory(id, values);
      toast.success('Category updated');
      router.push('/admin/finance/categories');
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    }
  };

  if (loading || !row) return <LoadingSpinner />;

  return (
    <>
      <PageHeader
        title="Edit expense category"
        subtitle={row.name}
        actions={<BackButton href="/admin/finance/categories" />}
      />
      <ExpenseCategoryForm
        isEdit
        initialValues={{
          name: row.name,
          code: row.code,
          sequence: row.sequence,
          description: row.description ?? '',
          isActive: row.isActive,
        }}
        onSubmit={onSubmit}
        onCancel={() => router.push('/admin/finance/categories')}
      />
    </>
  );
}
