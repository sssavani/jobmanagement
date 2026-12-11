'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button, Card, Form } from 'react-bootstrap';
import {
  taskManagerSchema,
  type TaskManagerFormValues,
} from '@/lib/schemas/taskManager';
import { UserStatus } from '@/types';

type TaskManagerFormProps = {
  initialValues?: Partial<TaskManagerFormValues>;
  isEdit?: boolean;
  onSubmit: (values: TaskManagerFormValues) => Promise<void>;
  onCancel: () => void;
};

export function TaskManagerForm({
  initialValues,
  isEdit = false,
  onSubmit,
  onCancel,
}: TaskManagerFormProps) {
  const form = useForm<TaskManagerFormValues>({
    resolver: zodResolver(taskManagerSchema),
    defaultValues: {
      name: '',
      username: '',
      mobile: '',
      password: '',
      confirmPassword: '',
      status: UserStatus.ACTIVE,
      ...initialValues,
    },
  });

  const save = async (values: TaskManagerFormValues) => {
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
            {isEdit ? (
              <div>
                <Form.Label>Status</Form.Label>
                <Form.Select {...form.register('status')}>
                  <option value={UserStatus.ACTIVE}>ACTIVE</option>
                  <option value={UserStatus.INACTIVE}>INACTIVE</option>
                </Form.Select>
              </div>
            ) : null}
          </div>
          <div className="d-flex gap-2 mt-4">
            <Button type="submit" disabled={form.formState.isSubmitting}>
              {isEdit ? 'Save' : 'Add'}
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