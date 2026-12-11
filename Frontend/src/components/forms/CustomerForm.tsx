'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button, Card, Form } from 'react-bootstrap';
import { customerSchema, type CustomerFormValues } from '@/lib/schemas/customer';
import { UserStatus } from '@/types';

type CustomerFormProps = {
  initialValues?: Partial<CustomerFormValues>;
  isEdit?: boolean;
  onSubmit: (values: CustomerFormValues) => Promise<void>;
  onCancel: () => void;
};

export function CustomerForm({
  initialValues,
  isEdit = false,
  onSubmit,
  onCancel,
}: CustomerFormProps) {
  const form = useForm<CustomerFormValues>({
    resolver: zodResolver(customerSchema),
    defaultValues: {
      companyName: '',
      username: '',
      password: '',
      confirmPassword: '',
      status: UserStatus.ACTIVE,
      ...initialValues,
    },
  });

  const save = async (values: CustomerFormValues) => {
    const password = values.password?.trim() ?? '';
    if (!isEdit && !password) {
      form.setError('password', { message: 'Password is required' });
      form.setError('confirmPassword', { message: 'Confirm password is required' });
      return;
    }
    await onSubmit(values);
  };

  return (
    <Card className="border-0 shadow-sm">
      <Card.Body>
        <Form autoComplete="off" onSubmit={form.handleSubmit(save)}>
          <div className="d-flex flex-column gap-3">
            <div>
              <Form.Label>Company Name</Form.Label>
              <Form.Control
                {...form.register('companyName')}
                isInvalid={!!form.formState.errors.companyName}
              />
              <Form.Control.Feedback type="invalid">
                {form.formState.errors.companyName?.message}
              </Form.Control.Feedback>
            </div>
            <div>
              <Form.Label>Username</Form.Label>
              <Form.Control
                autoComplete="off"
                {...form.register('username')}
                isInvalid={!!form.formState.errors.username}
              />
              <Form.Control.Feedback type="invalid">
                {form.formState.errors.username?.message}
              </Form.Control.Feedback>
            </div>
            {isEdit ? (
              <div>
                <Form.Label>Status</Form.Label>
                <Form.Select {...form.register('status')}>
                  <option value={UserStatus.ACTIVE}>ACTIVE</option>
                  <option value={UserStatus.INACTIVE}>INACTIVE</option>
                </Form.Select>
              </div>
            ) : null}
            <div>
              <Form.Label>Password{isEdit ? ' (optional)' : ''}</Form.Label>
              <Form.Control
                type="password"
                autoComplete="off"
                {...form.register('password')}
                isInvalid={!!form.formState.errors.password}
                placeholder={isEdit ? 'Leave blank to keep current' : 'Min 8 characters'}
              />
              <Form.Control.Feedback type="invalid">
                {form.formState.errors.password?.message}
              </Form.Control.Feedback>
            </div>
            <div>
              <Form.Label>Confirm password{isEdit ? ' (optional)' : ''}</Form.Label>
              <Form.Control
                type="password"
                autoComplete="off"
                {...form.register('confirmPassword')}
                isInvalid={!!form.formState.errors.confirmPassword}
                placeholder={isEdit ? 'Leave blank to keep current' : 'Re-enter password'}
              />
              <Form.Control.Feedback type="invalid">
                {form.formState.errors.confirmPassword?.message}
              </Form.Control.Feedback>
            </div>
          </div>
          <div className="d-flex gap-2 mt-4">
            <Button type="submit" disabled={form.formState.isSubmitting}>
              {isEdit ? 'Save changes' : 'Add customer'}
            </Button>
            <Button variant="outline-secondary" type="button" onClick={onCancel}>
              Back
            </Button>
          </div>
        </Form>
      </Card.Body>
    </Card>
  );
}
