'use client';

import { Suspense, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { BackButton } from '@/components/ui/BackButton';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { WorkTypeForm } from '@/components/forms/WorkTypeForm';
import { fetchWorkType, updateWorkType } from '@/lib/api/workTypes';
import type { WorkTypeFormValues } from '@/lib/schemas/workType';
import type { JobWorkType } from '@/types';
import { getApiErrorMessage } from '@/lib/errors';

export default function EditWorkTypePage() {
  return (
    <Suspense fallback={<LoadingSpinner />}>
      <EditWorkTypeContent />
    </Suspense>
  );
}

function EditWorkTypeContent() {
  const router = useRouter();
  const params = useParams();
  const id = Number(params.id);
  const [workType, setWorkType] = useState<JobWorkType | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    (async () => {
      try {
        setWorkType(await fetchWorkType(id));
      } catch (e) {
        toast.error(getApiErrorMessage(e));
        router.push('/admin/work-types');
      } finally {
        setLoading(false);
      }
    })();
  }, [id, router]);

  const onSubmit = async (values: WorkTypeFormValues) => {
    try {
      await updateWorkType(id, values);
      toast.success('Work type updated');
      router.push('/admin/work-types');
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    }
  };

  if (loading || !workType) return <LoadingSpinner />;

  return (
    <>
      <PageHeader
        title="Edit work type"
        subtitle={workType.name}
        actions={<BackButton href="/admin/work-types" />}
      />
      <WorkTypeForm
        isEdit
        initialValues={{
          name: workType.name,
          code: workType.code,
          sequence: workType.sequence,
          description: workType.description ?? '',
          isActive: workType.isActive,
        }}
        onSubmit={onSubmit}
        onCancel={() => router.push('/admin/work-types')}
      />
    </>
  );
}
