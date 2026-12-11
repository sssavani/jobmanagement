'use client';

import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button, Card, Form } from 'react-bootstrap';
import { adminUserSchema, type AdminUserFormValues } from '@/lib/schemas/adminUser';
import { fetchDepartmentOptions } from '@/lib/api/access';
import type { Department } from '@/types';
import { UserRole, UserStatus } from '@/types';
import { getApiErrorMessage } from '@/lib/errors';
import { toast } from 'react-toastify';

const ROLE_OPTIONS = [
  { id: 1, label: UserRole.SUPER_ADMIN },
  { id: 2, label: UserRole.ADMIN },
];

type AdminUserFormProps = {
  initialValues?: Partial<AdminUserFormValues>;
  isEdit?: boolean;
  onSubmit: (values: AdminUserFormValues) => Promise<void>;
  onCancel: () => void;
};

export function AdminUserForm({
  initialValues,
  isEdit = false,
  onSubmit,
  onCancel,
}: AdminUserFormProps) {
  const [departments, setDepartments] = useState<Department[]>([]);
  const form = useForm<AdminUserFormValues>({
    resolver: zodResolver(adminUserSchema),
    defaultValues: {
      name: '',
      email: '',
      mobile: '',
      username: '',
      password: '',
      confirmPassword: '',
      roleId: 2,
      departmentId: undefined,
      status: UserStatus.ACTIVE,
      ...initialValues,
    },
  });

  const roleId = Number(form.watch('roleId'));

  useEffect(() => {
    (async () => {
      try {
        setDepartments(await fetchDepartmentOptions());
      } catch (e) {
        toast.error(getApiErrorMessage(e));
      }
    })();
  }, []);

  const save = async (values: AdminUserFormValues) => {
    const password = values.password?.trim() ?? '';
    if (!isEdit && !password) {
      form.setError('password', { message: 'Password is required' });
      form.setError('confirmPassword', {
        message: 'Confirm password is required',
      });
      return;
    }
    const payload = {
      ...values,
      departmentId:
        Number(values.roleId) === 1 ? null : values.departmentId || null,
    };
    await onSubmit(payload);
  };

  return (
    <Card className="border-0 shadow-sm">
      <Card.Body>
        <Form autoComplete="off" onSubmit={form.handleSubmit(save)}>
          <div className="d-flex flex-column gap-3">
            <div>
              <Form.Label>Name</Form.Label>
              <Form.Control
                {...form.register('name')}
                isInvalid={!!form.formState.errors.name}
              />
              <Form.Control.Feedback type="invalid">
                {form.formState.errors.name?.message}
              </Form.Control.Feedback>
            </div>
            <div>
              <Form.Label>Username</Form.Label>
              <Form.Control
                {...form.register('username')}
                isInvalid={!!form.formState.errors.username}
              />
              <Form.Control.Feedback type="invalid">
                {form.formState.errors.username?.message}
              </Form.Control.Feedback>
            </div>
            <div>
              <Form.Label>Email</Form.Label>
              <Form.Control
                type="email"
                {...form.register('email')}
                isInvalid={!!form.formState.errors.email}
              />
              <Form.Control.Feedback type="invalid">
                {form.formState.errors.email?.message}
              </Form.Control.Feedback>
            </div>
            <div>
              <Form.Label>Mobile</Form.Label>
              <Form.Control
                {...form.register('mobile')}
                isInvalid={!!form.formState.errors.mobile}
              />
              <Form.Control.Feedback type="invalid">
                {form.formState.errors.mobile?.message}
              </Form.Control.Feedback>
            </div>
            <div>
              <Form.Label>Role</Form.Label>
              <Form.Select {...form.register('roleId')}>
                {ROLE_OPTIONS.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.label}
                  </option>
                ))}
              </Form.Select>
            </div>
            {roleId !== 1 ? (
              <div>
                <Form.Label>Department</Form.Label>
                <Form.Select
                  {...form.register('departmentId')}
                  isInvalid={!!form.formState.errors.departmentId}
                >
                  <option value="">Select department</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </Form.Select>
                <Form.Control.Feedback type="invalid">
                  {form.formState.errors.departmentId?.message}
                </Form.Control.Feedback>
                <Form.Text muted>
                  Privileges come from the selected department.
                </Form.Text>
              </div>
            ) : null}
            <div>
              <Form.Label>Status</Form.Label>
              <Form.Select {...form.register('status')}>
                <option value={UserStatus.ACTIVE}>ACTIVE</option>
                <option value={UserStatus.INACTIVE}>INACTIVE</option>
              </Form.Select>
            </div>
            <div>
              <Form.Label>Password{isEdit ? ' (optional)' : ''}</Form.Label>
              <Form.Control
                type="password"
                autoComplete="off"
                {...form.register('password')}
                isInvalid={!!form.formState.errors.password}
                placeholder={
                  isEdit ? 'Leave blank to keep current' : 'Min 8 characters'
                }
              />
              <Form.Control.Feedback type="invalid">
                {form.formState.errors.password?.message}
              </Form.Control.Feedback>
            </div>
            <div>
              <Form.Label>
                Confirm password{isEdit ? ' (optional)' : ''}
              </Form.Label>
              <Form.Control
                type="password"
                autoComplete="off"
                {...form.register('confirmPassword')}
                isInvalid={!!form.formState.errors.confirmPassword}
                placeholder={
                  isEdit ? 'Leave blank to keep current' : 'Re-enter password'
                }
              />
              <Form.Control.Feedback type="invalid">
                {form.formState.errors.confirmPassword?.message}
              </Form.Control.Feedback>
            </div>
          </div>
          <div className="d-flex gap-2 mt-4">
            <Button type="submit" disabled={form.formState.isSubmitting}>
              {isEdit ? 'Save changes' : 'Add user'}
            </Button>
            <Button
              variant="outline-secondary"
              type="button"
              onClick={onCancel}
            >
              Back
            </Button>
          </div>
        </Form>
      </Card.Body>
    </Card>
  );
}
