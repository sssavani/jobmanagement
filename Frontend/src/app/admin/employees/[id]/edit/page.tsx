'use client';

import { Suspense, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { BackButton } from '@/components/ui/BackButton';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { EmployeeForm } from '@/components/forms/EmployeeForm';
import { fetchEmployee, updateEmployee } from '@/lib/api/employees';
import type { EmployeeFormValues } from '@/lib/schemas/employee';
import type { Employee } from '@/types';
import { SalaryType } from '@/types';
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

  const onSubmit = async (values: EmployeeFormValues) => {
    try {
      const { password, confirmPassword: _c, ...rest } = values;
      const payload: Record<string, unknown> = { ...rest };
      const pwd = password?.trim() ?? '';
      if (pwd) payload.password = pwd;
      await updateEmployee(id, payload);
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
        initialValues={{
          name: employee.name,
          email: employee.email,
          mobile: employee.mobile,
          username: employee.username,
          password: '',
          confirmPassword: '',
          department: employee.department ?? '',
          designation: employee.designation ?? '',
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
