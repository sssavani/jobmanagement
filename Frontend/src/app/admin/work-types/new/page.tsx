'use client';

import { useRouter } from 'next/navigation';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { WorkTypeForm } from '@/components/forms/WorkTypeForm';
import { createWorkType } from '@/lib/api/workTypes';
import type { WorkTypeFormValues } from '@/lib/schemas/workType';
import { getApiErrorMessage } from '@/lib/errors';

export default function NewWorkTypePage() {
  const router = useRouter();

  const onSubmit = async (values: WorkTypeFormValues) => {
    try {
      await createWorkType(values);
      toast.success('Work type created');
      router.push('/admin/work-types');
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    }
  };

  return (
    <>
      <PageHeader title="Add work type" subtitle="Create a manufacturing process step" />
      <WorkTypeForm
        onSubmit={onSubmit}
        onCancel={() => router.push('/admin/work-types')}
      />
    </>
  );
}
