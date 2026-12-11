'use client';

import { Suspense, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { BackButton } from '@/components/ui/BackButton';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { JobTypeForm } from '@/components/forms/JobTypeForm';
import { fetchJobType, updateJobType } from '@/lib/api/jobTypes';
import type { JobTypeFormValues } from '@/lib/schemas/jobType';
import type { JobType } from '@/types';
import { getApiErrorMessage } from '@/lib/errors';

export default function EditJobTypePage() {
  return (
    <Suspense fallback={<LoadingSpinner />}>
      <EditJobTypeContent />
    </Suspense>
  );
}

function EditJobTypeContent() {
  const router = useRouter();
  const params = useParams();
  const id = Number(params.id);
  const [row, setRow] = useState<JobType | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    (async () => {
      try {
        setRow(await fetchJobType(id));
      } catch (e) {
        toast.error(getApiErrorMessage(e));
        router.push('/admin/job-types');
      } finally {
        setLoading(false);
      }
    })();
  }, [id, router]);

  const onSubmit = async (values: JobTypeFormValues) => {
    try {
      await updateJobType(id, {
        name: values.name,
        options: values.options,
      });
      toast.success('Job type updated');
      router.push('/admin/job-types');
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    }
  };

  if (loading || !row) return <LoadingSpinner />;

  return (
    <>
      <PageHeader
        title="Edit Job Type"
        subtitle={row.name}
        actions={<BackButton href="/admin/job-types" />}
      />
      <JobTypeForm
        isEdit
        initialValues={{
          name: row.name,
          options:
            row.options && row.options.length > 0
              ? row.options.map((o) => ({ label: o.label }))
              : [{ label: '' }],
        }}
        onSubmit={onSubmit}
        onCancel={() => router.push('/admin/job-types')}
      />
    </>
  );
}
