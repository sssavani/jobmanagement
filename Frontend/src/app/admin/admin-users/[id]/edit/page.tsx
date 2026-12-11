'use client';

import { Suspense, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { BackButton } from '@/components/ui/BackButton';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { AdminUserForm } from '@/components/forms/AdminUserForm';
import { fetchAdminUser, updateAdminUser } from '@/lib/api/adminUsers';
import type { AdminUserFormValues } from '@/lib/schemas/adminUser';
import type { AdminUser } from '@/types';
import { getApiErrorMessage } from '@/lib/errors';
import { useAuth } from '@/contexts/AuthContext';

export default function EditAdminUserPage() {
  return (
    <Suspense fallback={<LoadingSpinner />}>
      <EditAdminUserContent />
    </Suspense>
  );
}

function EditAdminUserContent() {
  const router = useRouter();
  const params = useParams();
  const id = Number(params.id);
  const { can } = useAuth();
  const [user, setUser] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!can('admin_users.update') || !id) {
      setLoading(false);
      return;
    }
    (async () => {
      try {
        setUser(await fetchAdminUser(id));
      } catch (e) {
        toast.error(getApiErrorMessage(e));
        router.push('/admin/admin-users');
      } finally {
        setLoading(false);
      }
    })();
  }, [id, can, router]);

  if (!can('admin_users.update')) {
    return (
      <PageHeader
        title="Access denied"
        subtitle="You do not have permission to update admin users"
      />
    );
  }

  const onSubmit = async (values: AdminUserFormValues) => {
    try {
      const { password, confirmPassword: _c, ...rest } = values;
      const payload: Record<string, unknown> = { ...rest };
      const pwd = password?.trim() ?? '';
      if (pwd) payload.password = pwd;
      await updateAdminUser(id, payload);
      toast.success('Admin user updated');
      router.push('/admin/admin-users');
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    }
  };

  if (loading || !user) return <LoadingSpinner />;

  return (
    <>
      <PageHeader
        title="Edit admin user"
        subtitle={user.name}
        actions={<BackButton href="/admin/admin-users" />}
      />
      <AdminUserForm
        isEdit
        initialValues={{
          name: user.name,
          email: user.email,
          mobile: user.mobile,
          username: user.username,
          password: '',
          confirmPassword: '',
          roleId: user.roleId,
          departmentId: user.departmentId ?? undefined,
          status: user.status,
        }}
        onSubmit={onSubmit}
        onCancel={() => router.push('/admin/admin-users')}
      />
    </>
  );
}
