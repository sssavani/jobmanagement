'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button, Card, Form } from 'react-bootstrap';
import { workTypeSchema, type WorkTypeFormValues } from '@/lib/schemas/workType';

type WorkTypeFormProps = {
  initialValues?: Partial<WorkTypeFormValues>;
  isEdit?: boolean;
  onSubmit: (values: WorkTypeFormValues) => Promise<void>;
  onCancel: () => void;
};

export function WorkTypeForm({
  initialValues,
  isEdit = false,
  onSubmit,
  onCancel,
}: WorkTypeFormProps) {
  const form = useForm<WorkTypeFormValues>({
    resolver: zodResolver(workTypeSchema),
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
                placeholder="e.g. LAMINATE_ENTRY"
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
                isInvalid={!!form.formState.errors.sequence}
                placeholder={isEdit ? undefined : 'Auto if empty'}
              />
              <Form.Control.Feedback type="invalid">
                {form.formState.errors.sequence?.message}
              </Form.Control.Feedback>
            </div>
            <div className="col-md-6 d-flex align-items-end">
              <Form.Check
                type="switch"
                id="work-type-active"
                label="Active"
                checked={!!form.watch('isActive')}
                onChange={(e) => form.setValue('isActive', e.target.checked)}
              />
            </div>
            <div className="col-md-6">
              <Form.Label>Description</Form.Label>
              <Form.Control as="textarea" rows={3} {...form.register('description')} />
            </div>
          </div>
          <div className="d-flex gap-2 mt-4">
            <Button type="submit" variant="primary" disabled={form.formState.isSubmitting}>
              {isEdit ? 'Save changes' : 'Add work type'}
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
