'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { BackButton } from '@/components/ui/BackButton';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { StockMovementForm } from '@/components/forms/StockMovementForm';
import { createStockMovement, fetchStockItems } from '@/lib/api/stock';
import { fetchJob, fetchJobs } from '@/lib/api/jobs';
import type { StockMovementFormValues } from '@/lib/schemas/stockMovement';
import type { Job, StockItem } from '@/types';
import { StockMovementType } from '@/types';
import { getApiErrorMessage } from '@/lib/errors';

export default function NewStockUsePage() {
  return (
    <Suspense fallback={<LoadingSpinner />}>
      <NewStockUseContent />
    </Suspense>
  );
}

function NewStockUseContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const prefilledJobId = Number(searchParams.get('jobId') || 0) || null;
  const [items, setItems] = useState<StockItem[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const stockItems = await fetchStockItems(true);
        setItems(stockItems);
        if (prefilledJobId) {
          const job = await fetchJob(prefilledJobId);
          setJobs([job]);
        } else {
          const jobsRes = await fetchJobs({ page: 1, limit: 100 });
          setJobs(jobsRes.data);
        }
      } catch (e) {
        toast.error(getApiErrorMessage(e));
      } finally {
        setLoading(false);
      }
    })();
  }, [prefilledJobId]);

  const onSubmit = async (values: StockMovementFormValues) => {
    try {
      await createStockMovement({
        ...values,
        type: StockMovementType.JOB_USE,
      });
      toast.success('Stock use recorded');
      if (values.jobId) {
        router.push(`/admin/jobs/${values.jobId}`);
      } else {
        router.push('/admin/stock/items');
      }
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <>
      <PageHeader
        title="Use stock on job"
        subtitle="Consume stock against a job"
        actions={
          <BackButton
            href={
              prefilledJobId
                ? `/admin/jobs/${prefilledJobId}`
                : '/admin/stock/items'
            }
          />
        }
      />
      <StockMovementForm
        items={items}
        jobs={jobs}
        lockedType={StockMovementType.JOB_USE}
        lockJob={!!prefilledJobId}
        initialValues={{
          type: StockMovementType.JOB_USE,
          jobId: prefilledJobId,
        }}
        submitLabel="Save use"
        onSubmit={onSubmit}
        onCancel={() =>
          prefilledJobId
            ? router.push(`/admin/jobs/${prefilledJobId}`)
            : router.push('/admin/stock/items')
        }
      />
    </>
  );
}
