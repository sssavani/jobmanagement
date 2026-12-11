'use client';

import { useRouter } from 'next/navigation';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { BackButton } from '@/components/ui/BackButton';
import { TaskManagerForm } from '@/components/forms/TaskManagerForm';
import { createTaskManager } from '@/lib/api/taskManagers';
import type { TaskManagerFormValues } from '@/lib/schemas/taskManager';
import { getApiErrorMessage } from '@/lib/errors';

export default function NewTaskManagerPage() {
  const router = useRouter();

  const onSubmit = async (values: TaskManagerFormValues) => {
    try {
      const password = values.password?.trim() ?? '';
      const { confirmPassword: _c, ...payload } = values;
      await createTaskManager({ ...payload, password });
      toast.success('Task manager created');
      router.push('/admin/task-managers');
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    }
  };

  return (
    <>
      <PageHeader
        title="Add task manager"
        subtitle="Create a task manager portal account"
        actions={<BackButton href="/admin/task-managers" />}
      />
      <TaskManagerForm
        onSubmit={onSubmit}
        onCancel={() => router.push('/admin/task-managers')}
      />
    </>
  );
}