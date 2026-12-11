'use client';

import { Suspense } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { BackButton } from '@/components/ui/BackButton';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { JobTypeForm } from '@/components/forms/JobTypeForm';
import { createJobType } from '@/lib/api/jobTypes';
import type { JobTypeFormValues } from '@/lib/schemas/jobType';
import { getApiErrorMessage } from '@/lib/errors';

export default function NewJobTypePage() {
  return (
    <Suspense fallback={<LoadingSpinner />}>
      <NewJobTypeContent />
    </Suspense>
  );
}

function NewJobTypeContent() {
  const router = useRouter();

  const onSubmit = async (values: JobTypeFormValues) => {
    try {
      await createJobType({
        name: values.name,
        options: values.options,
      });
      toast.success('Job type added');
      router.push('/admin/job-types');
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    }
  };

  return (
    <>
      <PageHeader
        title="Add Job Type"
        actions={<BackButton href="/admin/job-types" />}
      />
      <JobTypeForm
        onSubmit={onSubmit}
        onCancel={() => router.push('/admin/job-types')}
      />
    </>
  );
}
