'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button, Card, Form } from 'react-bootstrap';
import { useAuth } from '@/contexts/AuthContext';
import { employeeSchema, type EmployeeFormValues } from '@/lib/schemas/employee';
import { SalaryType, UserStatus } from '@/types';

type EmployeeFormProps = {
  initialValues?: Partial<EmployeeFormValues>;
  isEdit?: boolean;
  onSubmit: (values: EmployeeFormValues) => Promise<void>;
  onCancel: () => void;
};

export function EmployeeForm({
  initialValues,
  isEdit = false,
  onSubmit,
  onCancel,
}: EmployeeFormProps) {
  const { isSuperAdmin } = useAuth();
  const form = useForm<EmployeeFormValues>({
    resolver: zodResolver(employeeSchema),
    defaultValues: {
      name: '',
      email: '',
      mobile: '',
      username: '',
      password: '',
      confirmPassword: '',
      department: '',
      designation: '',
      status: UserStatus.ACTIVE,
      salaryType: SalaryType.DAILY,
      salaryAmount: 0,
      ...initialValues,
    },
  });

  const save = async (values: EmployeeFormValues) => {
    const password = values.password?.trim() ?? '';
    if (!isEdit && !password) {
      form.setError('password', { message: 'Password is required' });
      form.setError('confirmPassword', { message: 'Confirm password is required' });
      return;
    }
    if (!isSuperAdmin) {
      const { salaryType: _t, salaryAmount: _a, ...rest } = values;
      await onSubmit(rest as EmployeeFormValues);
      return;
    }
    await onSubmit(values);
  };

  return (
    <Card className="border-0 shadow-sm">
      <Card.Body>
        <Form onSubmit={form.handleSubmit(save)}>
          <div className="row g-3">
            <div className="col-md-6">
              <Form.Label>Name</Form.Label>
              <Form.Control
                {...form.register('name')}
                isInvalid={!!form.formState.errors.name}
              />
              <Form.Control.Feedback type="invalid">
                {form.formState.errors.name?.message}
              </Form.Control.Feedback>
            </div>
            <div className="col-md-6">
              <Form.Label>Username</Form.Label>
              <Form.Control
                {...form.register('username')}
                isInvalid={!!form.formState.errors.username}
              />
              <Form.Control.Feedback type="invalid">
                {form.formState.errors.username?.message}
              </Form.Control.Feedback>
            </div>
            <div className="col-md-6">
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
            <div className="col-md-6">
              <Form.Label>Mobile</Form.Label>
              <Form.Control
                {...form.register('mobile')}
                isInvalid={!!form.formState.errors.mobile}
              />
              <Form.Control.Feedback type="invalid">
                {form.formState.errors.mobile?.message}
              </Form.Control.Feedback>
            </div>
            <div className="col-md-6">
              <Form.Label>Department</Form.Label>
              <Form.Control {...form.register('department')} />
            </div>
            <div className="col-md-6">
              <Form.Label>Designation</Form.Label>
              <Form.Control {...form.register('designation')} />
            </div>
            {isSuperAdmin ? (
              <>
                <div className="col-md-6">
                  <Form.Label>Salary type</Form.Label>
                  <Form.Select
                    {...form.register('salaryType')}
                    isInvalid={!!form.formState.errors.salaryType}
                  >
                    <option value={SalaryType.DAILY}>Daily</option>
                    <option value={SalaryType.MONTHLY}>Monthly</option>
                  </Form.Select>
                  <Form.Control.Feedback type="invalid">
                    {form.formState.errors.salaryType?.message}
                  </Form.Control.Feedback>
                </div>
                <div className="col-md-6">
                  <Form.Label>Salary amount</Form.Label>
                  <Form.Control
                    type="number"
                    min={0}
                    step="0.01"
                    {...form.register('salaryAmount')}
                    isInvalid={!!form.formState.errors.salaryAmount}
                  />
                  <Form.Control.Feedback type="invalid">
                    {form.formState.errors.salaryAmount?.message}
                  </Form.Control.Feedback>
                </div>
              </>
            ) : null}
            {isEdit ? (
              <div className="col-md-6">
                <Form.Label>Status</Form.Label>
                <Form.Select {...form.register('status')}>
                  <option value={UserStatus.ACTIVE}>ACTIVE</option>
                  <option value={UserStatus.INACTIVE}>INACTIVE</option>
                </Form.Select>
              </div>
            ) : null}
            <div className="col-md-6">
              <Form.Label>Password{isEdit ? ' (optional)' : ''}</Form.Label>
              <Form.Control
                type="password"
                autoComplete="new-password"
                {...form.register('password')}
                isInvalid={!!form.formState.errors.password}
                placeholder={isEdit ? 'Leave blank to keep current' : 'Min 8 characters'}
              />
              <Form.Control.Feedback type="invalid">
                {form.formState.errors.password?.message}
              </Form.Control.Feedback>
            </div>
            <div className="col-md-6">
              <Form.Label>Confirm password{isEdit ? ' (optional)' : ''}</Form.Label>
              <Form.Control
                type="password"
                autoComplete="new-password"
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
              {isEdit ? 'Save changes' : 'Create employee'}
            </Button>
            <Button variant="outline-secondary" type="button" onClick={onCancel}>
              Cancel
            </Button>
          </div>
        </Form>
      </Card.Body>
    </Card>
  );
}
