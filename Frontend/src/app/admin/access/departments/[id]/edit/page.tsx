'use client';

import { Suspense, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { Button, Card, Form } from 'react-bootstrap';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { BackButton } from '@/components/ui/BackButton';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { fetchDepartment, updateDepartment } from '@/lib/api/access';
import type { Department } from '@/types';
import { UserStatus } from '@/types';
import { getApiErrorMessage } from '@/lib/errors';
import { useAuth } from '@/contexts/AuthContext';

type FormValues = {
  name: string;
  description: string;
  status: UserStatus;
};

export default function EditDepartmentPage() {
  return (
    <Suspense fallback={<LoadingSpinner />}>
      <EditDepartmentContent />
    </Suspense>
  );
}

function EditDepartmentContent() {
  const { can } = useAuth();
  const router = useRouter();
  const params = useParams();
  const id = Number(params.id);
  const [loading, setLoading] = useState(true);
  const form = useForm<FormValues>();

  useEffect(() => {
    if (!id || !can('access.departments.update')) {
      setLoading(false);
      return;
    }
    (async () => {
      try {
        const dept: Department = await fetchDepartment(id);
        form.reset({
          name: dept.name,
          description: dept.description ?? '',
          status: dept.status,
        });
      } catch (e) {
        toast.error(getApiErrorMessage(e));
        router.push('/admin/access/departments');
      } finally {
        setLoading(false);
      }
    })();
  }, [id, can, form, router]);

  if (!can('access.departments.update')) {
    return (
      <PageHeader
        title="Access denied"
        subtitle="You do not have permission to update departments"
      />
    );
  }

  if (loading) return <LoadingSpinner />;

  const onSubmit = async (values: FormValues) => {
    try {
      await updateDepartment(id, {
        name: values.name.trim(),
        description: values.description.trim() || undefined,
        status: values.status,
      });
      toast.success('Department updated');
      router.push('/admin/access/departments');
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    }
  };

  return (
    <>
      <PageHeader
        title="Edit department"
        actions={<BackButton href="/admin/access/departments" />}
      />
      <Card className="border-0 shadow-sm">
        <Card.Body>
          <Form autoComplete="off" onSubmit={form.handleSubmit(onSubmit)}>
            <div className="d-flex flex-column gap-3">
              <div>
                <Form.Label>Name</Form.Label>
                <Form.Control {...form.register('name', { required: true })} />
              </div>
              <div>
                <Form.Label>Description</Form.Label>
                <Form.Control as="textarea" rows={2} {...form.register('description')} />
              </div>
              <div>
                <Form.Label>Status</Form.Label>
                <Form.Select {...form.register('status')}>
                  <option value={UserStatus.ACTIVE}>ACTIVE</option>
                  <option value={UserStatus.INACTIVE}>INACTIVE</option>
                </Form.Select>
              </div>
            </div>
            <div className="d-flex gap-2 mt-4">
              <Button type="submit" disabled={form.formState.isSubmitting}>
                Save changes
              </Button>
              <Button
                variant="outline-secondary"
                type="button"
                onClick={() => router.push('/admin/access/departments')}
              >
                Back
              </Button>
            </div>
          </Form>
        </Card.Body>
      </Card>
    </>
  );
}
