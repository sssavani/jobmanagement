'use client';

import { Suspense, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { BackButton } from '@/components/ui/BackButton';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { StockItemForm } from '@/components/forms/StockItemForm';
import { fetchStockItem, updateStockItem } from '@/lib/api/stock';
import type { StockItemFormValues } from '@/lib/schemas/stockItem';
import type { StockItem } from '@/types';
import { getApiErrorMessage } from '@/lib/errors';

export default function EmployeeEditStockItemPage() {
  return (
    <Suspense fallback={<LoadingSpinner />}>
      <EditStockItemContent />
    </Suspense>
  );
}

function EditStockItemContent() {
  const router = useRouter();
  const params = useParams();
  const id = Number(params.id);
  const [row, setRow] = useState<StockItem | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    (async () => {
      try {
        setRow(await fetchStockItem(id));
      } catch (e) {
        toast.error(getApiErrorMessage(e));
        router.push('/employee/stock/items');
      } finally {
        setLoading(false);
      }
    })();
  }, [id, router]);

  const onSubmit = async (values: StockItemFormValues) => {
    try {
      await updateStockItem(id, values);
      toast.success('Stock item updated');
      router.push('/employee/stock/items');
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    }
  };

  if (loading || !row) return <LoadingSpinner />;

  return (
    <>
      <PageHeader
        title="Edit stock item"
        subtitle={`${row.name} — on hand ${Number(row.onHand ?? 0)} ${row.unit}`}
        actions={<BackButton href="/employee/stock/items" />}
      />
      <StockItemForm
        isEdit
        initialValues={{
          name: row.name,
          code: row.code,
          unit: row.unit,
          description: row.description ?? '',
          isActive: row.isActive,
        }}
        onSubmit={onSubmit}
        onCancel={() => router.push('/employee/stock/items')}
      />
    </>
  );
}
