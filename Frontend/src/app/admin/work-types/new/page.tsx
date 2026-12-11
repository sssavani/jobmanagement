'use client';

import { useRouter } from 'next/navigation';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { BackButton } from '@/components/ui/BackButton';
import { WorkTypeForm } from '@/components/forms/WorkTypeForm';
import { createWorkType } from '@/lib/api/workTypes';
import type { WorkTypeFormValues } from '@/lib/schemas/workType';
import { getApiErrorMessage } from '@/lib/errors';

export default function NewWorkTypePage() {
  const router = useRouter();

  const onSubmit = async (values: WorkTypeFormValues) => {
    try {
      await createWorkType({
        name: values.name,
        attachmentEnabled: values.attachmentEnabled,
      });
      toast.success('Job work type added');
      router.push('/admin/work-types');
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    }
  };

  return (
    <>
      <PageHeader
        title="Add Job Work Type"
        subtitle="Add a manufacturing process step"
        actions={<BackButton href="/admin/work-types" />}
      />
      <WorkTypeForm
        onSubmit={onSubmit}
        onCancel={() => router.push('/admin/work-types')}
      />
    </>
  );
}
