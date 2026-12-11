'use client';

import { useRouter } from 'next/navigation';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { BackButton } from '@/components/ui/BackButton';
import { CustomerForm } from '@/components/forms/CustomerForm';
import { createCustomer } from '@/lib/api/customers';
import type { CustomerFormValues } from '@/lib/schemas/customer';
import { getApiErrorMessage } from '@/lib/errors';

export default function NewCustomerPage() {
  const router = useRouter();

  const onSubmit = async (values: CustomerFormValues) => {
    try {
      const password = values.password?.trim() ?? '';
      const companyName = values.companyName.trim();
      await createCustomer({
        customerName: companyName,
        companyName,
        username: values.username,
        password,
        status: values.status,
      });
      toast.success('Customer created');
      router.push('/admin/customers');
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    }
  };

  return (
    <>
      <PageHeader
        title="Add customer"
        subtitle="Add a customer for job orders"
        actions={<BackButton href="/admin/customers" />}
      />
      <CustomerForm
        onSubmit={onSubmit}
        onCancel={() => router.push('/admin/customers')}
      />
    </>
  );
}
