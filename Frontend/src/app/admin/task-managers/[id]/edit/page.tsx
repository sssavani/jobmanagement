'use client';

import { Suspense, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { BackButton } from '@/components/ui/BackButton';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { TaskManagerForm } from '@/components/forms/TaskManagerForm';
import { fetchTaskManager, updateTaskManager } from '@/lib/api/taskManagers';
import type { TaskManagerFormValues } from '@/lib/schemas/taskManager';
import type { TaskManager } from '@/types';
import { getApiErrorMessage } from '@/lib/errors';

export default function EditTaskManagerPage() {
  return (
    <Suspense fallback={<LoadingSpinner />}>
      <EditTaskManagerContent />
    </Suspense>
  );
}

function EditTaskManagerContent() {
  const router = useRouter();
  const params = useParams();
  const id = Number(params.id);
  const [row, setRow] = useState<TaskManager | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    (async () => {
      try {
        setRow(await fetchTaskManager(id));
      } catch (e) {
        toast.error(getApiErrorMessage(e));
        router.push('/admin/task-managers');
      } finally {
        setLoading(false);
      }
    })();
  }, [id, router]);

  const onSubmit = async (values: TaskManagerFormValues) => {
    try {
      const { password, confirmPassword: _c, ...rest } = values;
      const payload: Record<string, unknown> = { ...rest };
      const pwd = password?.trim() ?? '';
      if (pwd) payload.password = pwd;
      await updateTaskManager(id, payload);
      toast.success('Task manager updated');
      router.push('/admin/task-managers');
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    }
  };

  if (loading || !row) return <LoadingSpinner />;

  return (
    <>
      <PageHeader
        title="Edit task manager"
        subtitle={row.name}
        actions={<BackButton href="/admin/task-managers" />}
      />
      <TaskManagerForm
        isEdit
        initialValues={{
          name: row.name,
          username: row.username,
          mobile: row.mobile,
          password: '',
          confirmPassword: '',
          status: row.status,
        }}
        onSubmit={onSubmit}
        onCancel={() => router.push('/admin/task-managers')}
      />
    </>
  );
}