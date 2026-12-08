'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button, Card, Form } from 'react-bootstrap';
import {
  stockItemSchema,
  type StockItemFormValues,
} from '@/lib/schemas/stockItem';

type StockItemFormProps = {
  initialValues?: Partial<StockItemFormValues>;
  isEdit?: boolean;
  onSubmit: (values: StockItemFormValues) => Promise<void>;
  onCancel: () => void;
};

export function StockItemForm({
  initialValues,
  isEdit = false,
  onSubmit,
  onCancel,
}: StockItemFormProps) {
  const form = useForm<StockItemFormValues>({
    resolver: zodResolver(stockItemSchema),
    defaultValues: {
      name: '',
      code: '',
      unit: 'pcs',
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
                placeholder="e.g. PAPER_A4"
              />
              <Form.Control.Feedback type="invalid">
                {form.formState.errors.code?.message}
              </Form.Control.Feedback>
            </div>
            <div className="col-md-6">
              <Form.Label>Unit</Form.Label>
              <Form.Control
                {...form.register('unit')}
                isInvalid={!!form.formState.errors.unit}
                placeholder="pcs"
              />
              <Form.Control.Feedback type="invalid">
                {form.formState.errors.unit?.message}
              </Form.Control.Feedback>
            </div>
            <div className="col-md-6 d-flex align-items-end">
              <Form.Check
                type="switch"
                id="stock-item-active"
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
              {isEdit ? 'Save changes' : 'Add stock item'}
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
