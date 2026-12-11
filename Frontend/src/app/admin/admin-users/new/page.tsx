'use client';

import { useRouter } from 'next/navigation';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { BackButton } from '@/components/ui/BackButton';
import { AdminUserForm } from '@/components/forms/AdminUserForm';
import { createAdminUser } from '@/lib/api/adminUsers';
import type { AdminUserFormValues } from '@/lib/schemas/adminUser';
import { getApiErrorMessage } from '@/lib/errors';
import { useAuth } from '@/contexts/AuthContext';

export default function NewAdminUserPage() {
  const router = useRouter();
  const { can } = useAuth();

  if (!can('admin_users.add')) {
    return (
      <PageHeader
        title="Access denied"
        subtitle="You do not have permission to add admin users"
      />
    );
  }

  const onSubmit = async (values: AdminUserFormValues) => {
    try {
      const password = values.password?.trim() ?? '';
      const { confirmPassword: _c, ...payload } = values;
      await createAdminUser({ ...payload, password });
      toast.success('Admin user created');
      router.push('/admin/admin-users');
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    }
  };

  return (
    <>
      <PageHeader
        title="Add admin user"
        subtitle="Add a system administrator account"
        actions={<BackButton href="/admin/admin-users" />}
      />
      <AdminUserForm
        onSubmit={onSubmit}
        onCancel={() => router.push('/admin/admin-users')}
      />
    </>
  );
}
