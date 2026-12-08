'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { BackButton } from '@/components/ui/BackButton';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { StockMovementForm } from '@/components/forms/StockMovementForm';
import { createStockMovement, fetchStockItems } from '@/lib/api/stock';
import type { StockMovementFormValues } from '@/lib/schemas/stockMovement';
import type { StockItem } from '@/types';
import { StockMovementType } from '@/types';
import { getApiErrorMessage } from '@/lib/errors';

export default function EmployeeNewStockEntryPage() {
  const router = useRouter();
  const [items, setItems] = useState<StockItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        setItems(await fetchStockItems(true));
      } catch (e) {
        toast.error(getApiErrorMessage(e));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const onSubmit = async (values: StockMovementFormValues) => {
    try {
      await createStockMovement({
        ...values,
        type: StockMovementType.IN,
        jobId: null,
      });
      toast.success('Stock entry recorded');
      router.push('/employee/stock/entries');
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <>
      <PageHeader
        title="Add stock entry"
        subtitle="Increase on-hand quantity"
        actions={<BackButton href="/employee/stock/entries" />}
      />
      <StockMovementForm
        items={items}
        lockedType={StockMovementType.IN}
        submitLabel="Save entry"
        onSubmit={onSubmit}
        onCancel={() => router.push('/employee/stock/entries')}
      />
    </>
  );
}
