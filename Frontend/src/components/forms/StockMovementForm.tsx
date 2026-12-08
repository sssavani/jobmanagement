'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button, Card, Form } from 'react-bootstrap';
import {
  stockMovementSchema,
  type StockMovementFormValues,
} from '@/lib/schemas/stockMovement';
import type { Job, StockItem } from '@/types';
import { StockMovementType } from '@/types';

type StockMovementFormProps = {
  items: StockItem[];
  jobs?: Job[];
  initialValues?: Partial<StockMovementFormValues>;
  lockedType?: StockMovementType;
  lockJob?: boolean;
  submitLabel: string;
  onSubmit: (values: StockMovementFormValues) => Promise<void>;
  onCancel: () => void;
};

export function StockMovementForm({
  items,
  jobs = [],
  initialValues,
  lockedType,
  lockJob = false,
  submitLabel,
  onSubmit,
  onCancel,
}: StockMovementFormProps) {
  const type = lockedType ?? initialValues?.type ?? StockMovementType.IN;
  const showJob =
    type === StockMovementType.JOB_USE || type === StockMovementType.WASTAGE;

  const form = useForm<StockMovementFormValues>({
    resolver: zodResolver(stockMovementSchema),
    defaultValues: {
      stockItemId: 0,
      type,
      quantity: undefined as unknown as number,
      jobId: null,
      movedAt: new Date().toISOString().slice(0, 10),
      remarks: '',
      ...initialValues,
      type,
    },
  });

  return (
    <Card className="border-0 shadow-sm">
      <Card.Body>
        <Form onSubmit={form.handleSubmit(onSubmit)}>
          <input type="hidden" {...form.register('type')} />
          <div className="row g-3">
            <div className="col-md-6">
              <Form.Label>Stock item</Form.Label>
              <Form.Select
                {...form.register('stockItemId')}
                isInvalid={!!form.formState.errors.stockItemId}
              >
                <option value={0}>Select item</option>
                {items.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name} ({item.code}) — on hand{' '}
                    {Number(item.onHand ?? 0)} {item.unit}
                  </option>
                ))}
              </Form.Select>
              <Form.Control.Feedback type="invalid">
                {form.formState.errors.stockItemId?.message}
              </Form.Control.Feedback>
            </div>
            <div className="col-md-6">
              <Form.Label>Quantity</Form.Label>
              <Form.Control
                type="number"
                min={0.01}
                step="0.01"
                {...form.register('quantity')}
                isInvalid={!!form.formState.errors.quantity}
              />
              <Form.Control.Feedback type="invalid">
                {form.formState.errors.quantity?.message}
              </Form.Control.Feedback>
            </div>
            <div className="col-md-6">
              <Form.Label>Date</Form.Label>
              <Form.Control
                type="date"
                {...form.register('movedAt')}
                isInvalid={!!form.formState.errors.movedAt}
              />
              <Form.Control.Feedback type="invalid">
                {form.formState.errors.movedAt?.message}
              </Form.Control.Feedback>
            </div>
            {showJob ? (
              <div className="col-md-6">
                <Form.Label>
                  Job
                  {type === StockMovementType.WASTAGE ? ' (optional)' : ''}
                </Form.Label>
                <Form.Select
                  {...form.register('jobId')}
                  disabled={lockJob}
                  isInvalid={!!form.formState.errors.jobId}
                >
                  <option value="">
                    {type === StockMovementType.WASTAGE
                      ? 'No job (manual)'
                      : 'Select job'}
                  </option>
                  {jobs.map((job) => (
                    <option key={job.id} value={job.id}>
                      {job.jobNumber} — {job.title}
                    </option>
                  ))}
                </Form.Select>
                <Form.Control.Feedback type="invalid">
                  {form.formState.errors.jobId?.message}
                </Form.Control.Feedback>
              </div>
            ) : null}
            <div className="col-md-6">
              <Form.Label>Remarks</Form.Label>
              <Form.Control
                as="textarea"
                rows={2}
                {...form.register('remarks')}
              />
            </div>
          </div>
          <div className="d-flex gap-2 mt-4">
            <Button type="submit">{submitLabel}</Button>
            <Button type="button" variant="outline-secondary" onClick={onCancel}>
              Back
            </Button>
          </div>
        </Form>
      </Card.Body>
    </Card>
  );
}
