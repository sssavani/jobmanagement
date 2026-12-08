'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { BackButton } from '@/components/ui/BackButton';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { StockMovementForm } from '@/components/forms/StockMovementForm';
import { createStockMovement, fetchStockItems } from '@/lib/api/stock';
import { fetchJobs } from '@/lib/api/jobs';
import type { StockMovementFormValues } from '@/lib/schemas/stockMovement';
import type { Job, StockItem } from '@/types';
import { StockMovementType } from '@/types';
import { getApiErrorMessage } from '@/lib/errors';

export default function NewWastagePage() {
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
        const [stockItems, jobsRes] = await Promise.all([
          fetchStockItems(true),
          fetchJobs({ page: 1, limit: 100 }),
        ]);
        setItems(stockItems);
        setJobs(jobsRes.data);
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
      if (prefilledJobId) {
        router.push(`/admin/jobs/${prefilledJobId}`);
      } else {
        router.push('/admin/stock/wastage');
      }
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <>
      <PageHeader
        title="Add wastage"
        subtitle="Add stock written off (optionally against a job)"
        actions={
          <BackButton
            href={
              prefilledJobId
                ? `/admin/jobs/${prefilledJobId}`
                : '/admin/stock/wastage'
            }
          />
        }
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
        onCancel={() =>
          prefilledJobId
            ? router.push(`/admin/jobs/${prefilledJobId}`)
            : router.push('/admin/stock/wastage')
        }
      />
    </>
  );
}
