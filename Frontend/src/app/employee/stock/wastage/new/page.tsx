'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { BackButton } from '@/components/ui/BackButton';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { StockMovementForm } from '@/components/forms/StockMovementForm';
import { createStockMovement, fetchStockItems } from '@/lib/api/stock';
import { fetchMyWork } from '@/lib/api/employeeWork';
import type { StockMovementFormValues } from '@/lib/schemas/stockMovement';
import type { Job, StockItem } from '@/types';
import { StockMovementType } from '@/types';
import { getApiErrorMessage } from '@/lib/errors';

export default function EmployeeNewWastagePage() {
  return (
    <Suspense fallback={<LoadingSpinner />}>
      <NewWastageContent />
    </Suspense>
  );
}

function NewWastageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const prefilledJobId = Number(searchParams.get('jobId') || 0) || null;
  const [items, setItems] = useState<StockItem[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [stockItems, tasks] = await Promise.all([
          fetchStockItems(true),
          fetchMyWork(),
        ]);
        setItems(stockItems);
        const unique = new Map<number, Job>();
        for (const task of tasks) {
          if (task.job?.id) unique.set(task.job.id, task.job);
        }
        setJobs(Array.from(unique.values()));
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
        type: StockMovementType.WASTAGE,
        jobId: values.jobId || null,
      });
      toast.success('Wastage recorded');
      router.push('/employee/stock/wastage');
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <>
      <PageHeader
        title="Add wastage"
        subtitle="Add stock written off (optionally against your job)"
        actions={<BackButton href="/employee/stock/wastage" />}
      />
      <StockMovementForm
        items={items}
        jobs={jobs}
        lockedType={StockMovementType.WASTAGE}
        lockJob={!!prefilledJobId}
        initialValues={{
          type: StockMovementType.WASTAGE,
          jobId: prefilledJobId,
        }}
        submitLabel="Save wastage"
        onSubmit={onSubmit}
        onCancel={() => router.push('/employee/stock/wastage')}
      />
    </>
  );
}
