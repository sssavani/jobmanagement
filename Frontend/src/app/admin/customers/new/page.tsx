'use client';

import { useRouter } from 'next/navigation';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { CustomerForm } from '@/components/forms/CustomerForm';
import { createCustomer } from '@/lib/api/customers';
import type { CustomerFormValues } from '@/lib/schemas/customer';
import { getApiErrorMessage } from '@/lib/errors';

export default function NewCustomerPage() {
  const router = useRouter();

  const onSubmit = async (values: CustomerFormValues) => {
    try {
      const password = values.password?.trim() ?? '';
      const { confirmPassword: _c, ...payload } = values;
      await createCustomer({
        ...payload,
        email: values.email || undefined,
        password,
      });
      toast.success('Customer created');
      router.push('/admin/customers');
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    }
  };

  return (
    <>
      <PageHeader title="Add customer" subtitle="Create a customer for job orders" />
      <CustomerForm
        onSubmit={onSubmit}
        onCancel={() => router.push('/admin/customers')}
      />
    </>
  );
}
