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
      customerName: '',
      companyName: '',
      contactPerson: '',
      mobile: '',
      email: '',
      billingAddress: '',
      shippingAddress: '',
      gstNumber: '',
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
        <Form onSubmit={form.handleSubmit(save)}>
          <div className="row g-3">
            <div className="col-md-6">
              <Form.Label>Customer name</Form.Label>
              <Form.Control
                {...form.register('customerName')}
                isInvalid={!!form.formState.errors.customerName}
              />
              <Form.Control.Feedback type="invalid">
                {form.formState.errors.customerName?.message}
              </Form.Control.Feedback>
            </div>
            <div className="col-md-6">
              <Form.Label>Company</Form.Label>
              <Form.Control {...form.register('companyName')} />
            </div>
            <div className="col-md-6">
              <Form.Label>Contact person</Form.Label>
              <Form.Control {...form.register('contactPerson')} />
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
              <Form.Label>GST number</Form.Label>
              <Form.Control {...form.register('gstNumber')} />
            </div>
            <div className="col-md-6">
              <Form.Label>Username</Form.Label>
              <Form.Control
                autoComplete="username"
                {...form.register('username')}
                isInvalid={!!form.formState.errors.username}
              />
              <Form.Control.Feedback type="invalid">
                {form.formState.errors.username?.message}
              </Form.Control.Feedback>
            </div>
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
            <div className="col-12">
              <Form.Label>Billing address</Form.Label>
              <Form.Control as="textarea" rows={2} {...form.register('billingAddress')} />
            </div>
            <div className="col-12">
              <Form.Label>Shipping address</Form.Label>
              <Form.Control as="textarea" rows={2} {...form.register('shippingAddress')} />
            </div>
          </div>
          <div className="d-flex gap-2 mt-4">
            <Button type="submit" disabled={form.formState.isSubmitting}>
              {isEdit ? 'Save changes' : 'Create customer'}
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
