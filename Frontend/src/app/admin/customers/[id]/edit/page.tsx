'use client';

import { Suspense, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { BackButton } from '@/components/ui/BackButton';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { CustomerForm } from '@/components/forms/CustomerForm';
import { fetchCustomer, updateCustomer } from '@/lib/api/customers';
import type { CustomerFormValues } from '@/lib/schemas/customer';
import type { Customer } from '@/types';
import { getApiErrorMessage } from '@/lib/errors';
import { formatCustomerLabel } from '@/lib/formatCustomer';

export default function EditCustomerPage() {
  return (
    <Suspense fallback={<LoadingSpinner />}>
      <EditCustomerContent />
    </Suspense>
  );
}

function EditCustomerContent() {
  const router = useRouter();
  const params = useParams();
  const id = Number(params.id);
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    (async () => {
      try {
        setCustomer(await fetchCustomer(id));
      } catch (e) {
        toast.error(getApiErrorMessage(e));
        router.push('/admin/customers');
      } finally {
        setLoading(false);
      }
    })();
  }, [id, router]);

  const onSubmit = async (values: CustomerFormValues) => {
    try {
      const companyName = values.companyName.trim();
      const payload: Record<string, unknown> = {
        customerName: companyName,
        companyName,
        username: values.username,
        status: values.status,
        email: null,
        billingAddress: null,
        shippingAddress: null,
        gstNumber: null,
      };
      const pwd = values.password?.trim() ?? '';
      if (pwd) payload.password = pwd;
      await updateCustomer(id, payload);
      toast.success('Customer updated');
      router.push('/admin/customers');
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    }
  };

  if (loading || !customer) return <LoadingSpinner />;

  return (
    <>
      <PageHeader
        title="Edit customer"
        subtitle={formatCustomerLabel(customer)}
        actions={<BackButton href="/admin/customers" />}
      />
      <CustomerForm
        isEdit
        initialValues={{
          companyName:
            customer.companyName?.trim() ||
            customer.customerName ||
            '',
          username: customer.username ?? '',
          password: '',
          confirmPassword: '',
          status: customer.status,
        }}
        onSubmit={onSubmit}
        onCancel={() => router.push('/admin/customers')}
      />
    </>
  );
}
