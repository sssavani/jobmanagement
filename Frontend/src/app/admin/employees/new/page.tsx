'use client';

import { useRouter } from 'next/navigation';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { BackButton } from '@/components/ui/BackButton';
import { EmployeeForm } from '@/components/forms/EmployeeForm';
import { createEmployee } from '@/lib/api/employees';
import type { EmployeeFormValues } from '@/lib/schemas/employee';
import { getApiErrorMessage } from '@/lib/errors';

export default function NewEmployeePage() {
  const router = useRouter();

  const onSubmit = async (values: EmployeeFormValues) => {
    try {
      const password = values.password?.trim() ?? '';
      const { confirmPassword: _c, ...payload } = values;
      await createEmployee({ ...payload, password });
      toast.success('Employee created');
      router.push('/admin/employees');
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    }
  };

  return (
    <>
      <PageHeader
        title="Add employee"
        subtitle="Add a shop-floor workforce account"
        actions={<BackButton href="/admin/employees" />}
      />
      <EmployeeForm
        onSubmit={onSubmit}
        onCancel={() => router.push('/admin/employees')}
      />
    </>
  );
}
