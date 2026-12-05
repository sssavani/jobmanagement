'use client';

import { useRouter } from 'next/navigation';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { StockItemForm } from '@/components/forms/StockItemForm';
import { createStockItem } from '@/lib/api/stock';
import type { StockItemFormValues } from '@/lib/schemas/stockItem';
import { getApiErrorMessage } from '@/lib/errors';

export default function EmployeeNewStockItemPage() {
  const router = useRouter();

  const onSubmit = async (values: StockItemFormValues) => {
    try {
      await createStockItem(values);
      toast.success('Stock item created');
      router.push('/employee/stock/items');
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    }
  };

  return (
    <>
      <PageHeader
        title="Add stock item"
        subtitle="Create a material or consumable in the catalog"
      />
      <StockItemForm
        onSubmit={onSubmit}
        onCancel={() => router.push('/employee/stock/items')}
      />
    </>
  );
}
