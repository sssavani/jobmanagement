'use client';

import { useRouter } from 'next/navigation';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { BackButton } from '@/components/ui/BackButton';
import { EmployeeForm } from '@/components/forms/EmployeeForm';
import { createEmployee, uploadEmployeePhoto } from '@/lib/api/employees';
import type { EmployeeFormValues } from '@/lib/schemas/employee';
import { getApiErrorMessage } from '@/lib/errors';

export default function NewEmployeePage() {
  const router = useRouter();

  const onSubmit = async (values: EmployeeFormValues, photoFile: File | null) => {
    try {
      const employee = await createEmployee({ ...values });
      if (photoFile) {
        await uploadEmployeePhoto(employee.id, photoFile);
      }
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
