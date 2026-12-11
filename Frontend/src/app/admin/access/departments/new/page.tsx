'use client';

import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { Button, Card, Form } from 'react-bootstrap';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { BackButton } from '@/components/ui/BackButton';
import { createDepartment } from '@/lib/api/access';
import { UserStatus } from '@/types';
import { getApiErrorMessage } from '@/lib/errors';
import { useAuth } from '@/contexts/AuthContext';

type FormValues = {
  name: string;
  description: string;
  status: UserStatus;
};

export default function NewDepartmentPage() {
  const router = useRouter();
  const { can } = useAuth();
  const form = useForm<FormValues>({
    defaultValues: {
      name: '',
      description: '',
      status: UserStatus.ACTIVE,
    },
  });

  if (!can('access.departments.add')) {
    return (
      <PageHeader
        title="Access denied"
        subtitle="You do not have permission to add departments"
      />
    );
  }

  const onSubmit = async (values: FormValues) => {
    try {
      const dept = await createDepartment({
        name: values.name.trim(),
        description: values.description.trim() || undefined,
        status: values.status,
      });
      toast.success('Department created');
      router.push(`/admin/access/departments/${dept.id}/privileges`);
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    }
  };

  return (
    <>
      <PageHeader
        title="Add department"
        subtitle="Create a department, then set privileges"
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
                Add department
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
