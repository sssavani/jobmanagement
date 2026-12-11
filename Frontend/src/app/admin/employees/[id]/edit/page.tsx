'use client';

import { Suspense, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { BackButton } from '@/components/ui/BackButton';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { EmployeeForm } from '@/components/forms/EmployeeForm';
import {
  fetchEmployee,
  updateEmployee,
  uploadEmployeePhoto,
} from '@/lib/api/employees';
import {
  toDateInputValue,
  type EmployeeFormValues,
} from '@/lib/schemas/employee';
import type { Employee } from '@/types';
import { Gender, SalaryType } from '@/types';
import { getApiErrorMessage } from '@/lib/errors';

export default function EditEmployeePage() {
  return (
    <Suspense fallback={<LoadingSpinner />}>
      <EditEmployeeContent />
    </Suspense>
  );
}

function EditEmployeeContent() {
  const router = useRouter();
  const params = useParams();
  const id = Number(params.id);
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    (async () => {
      try {
        setEmployee(await fetchEmployee(id));
      } catch (e) {
        toast.error(getApiErrorMessage(e));
        router.push('/admin/employees');
      } finally {
        setLoading(false);
      }
    })();
  }, [id, router]);

  const onSubmit = async (
    values: EmployeeFormValues,
    photoFile: File | null,
  ) => {
    try {
      await updateEmployee(id, { ...values });
      if (photoFile) {
        await uploadEmployeePhoto(id, photoFile);
      }
      toast.success('Employee updated');
      router.push('/admin/employees');
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    }
  };

  if (loading || !employee) return <LoadingSpinner />;

  return (
    <>
      <PageHeader
        title="Edit employee"
        subtitle={`${employee.employeeCode} — ${employee.name}`}
        actions={<BackButton href="/admin/employees" />}
      />
      <EmployeeForm
        isEdit
        employee={employee}
        initialValues={{
          name: employee.name,
          mobile: employee.mobile,
          gender: employee.gender ?? Gender.MALE,
          joiningDate: toDateInputValue(
            employee.joiningDate ?? employee.createdAt,
          ),
          status: employee.status,
          salaryType: employee.salaryType ?? SalaryType.DAILY,
          salaryAmount: Number(employee.salaryAmount ?? 0),
        }}
        onSubmit={onSubmit}
        onCancel={() => router.push('/admin/employees')}
      />
    </>
  );
}
