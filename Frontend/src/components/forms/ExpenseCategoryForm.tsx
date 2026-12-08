'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button, Card, Form } from 'react-bootstrap';
import {
  expenseCategorySchema,
  type ExpenseCategoryFormValues,
} from '@/lib/schemas/expenseCategory';

type ExpenseCategoryFormProps = {
  initialValues?: Partial<ExpenseCategoryFormValues>;
  isEdit?: boolean;
  onSubmit: (values: ExpenseCategoryFormValues) => Promise<void>;
  onCancel: () => void;
};

export function ExpenseCategoryForm({
  initialValues,
  isEdit = false,
  onSubmit,
  onCancel,
}: ExpenseCategoryFormProps) {
  const form = useForm<ExpenseCategoryFormValues>({
    resolver: zodResolver(expenseCategorySchema),
    defaultValues: {
      name: '',
      code: '',
      sequence: undefined,
      description: '',
      isActive: true,
      ...initialValues,
    },
  });

  const syncCodeFromName = (name: string) => {
    if (isEdit) return;
    const currentCode = form.getValues('code');
    if (currentCode && currentCode.trim().length > 0) return;
    form.setValue(
      'code',
      name
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9]+/g, '_')
        .replace(/^_|_$/g, ''),
      { shouldValidate: true },
    );
  };

  return (
    <Card className="border-0 shadow-sm">
      <Card.Body>
        <Form onSubmit={form.handleSubmit(onSubmit)}>
          <div className="row g-3">
            <div className="col-md-6">
              <Form.Label>Name</Form.Label>
              <Form.Control
                {...form.register('name', {
                  onChange: (e) => syncCodeFromName(e.target.value),
                })}
                isInvalid={!!form.formState.errors.name}
              />
              <Form.Control.Feedback type="invalid">
                {form.formState.errors.name?.message}
              </Form.Control.Feedback>
            </div>
            <div className="col-md-6">
              <Form.Label>Code</Form.Label>
              <Form.Control
                {...form.register('code')}
                isInvalid={!!form.formState.errors.code}
                placeholder="e.g. TRAVEL"
              />
              <Form.Control.Feedback type="invalid">
                {form.formState.errors.code?.message}
              </Form.Control.Feedback>
            </div>
            <div className="col-md-6">
              <Form.Label>Sequence</Form.Label>
              <Form.Control
                type="number"
                min={0}
                {...form.register('sequence')}
              />
            </div>
            <div className="col-md-6 d-flex align-items-end">
              <Form.Check
                type="switch"
                id="expense-category-active"
                label="Active"
                {...form.register('isActive')}
              />
            </div>
            <div className="col-md-6">
              <Form.Label>Description</Form.Label>
              <Form.Control
                as="textarea"
                rows={3}
                {...form.register('description')}
              />
            </div>
          </div>
          <div className="d-flex gap-2 mt-4">
            <Button type="submit">
              {isEdit ? 'Save changes' : 'Add category'}
            </Button>
            <Button type="button" variant="outline-secondary" onClick={onCancel}>
              Back
            </Button>
          </div>
        </Form>
      </Card.Body>
    </Card>
  );
}
