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
      attachmentEnabled: false,
      ...initialValues,
    },
  });

  return (
    <Card className="border-0 shadow-sm">
      <Card.Body>
        <Form autoComplete="off" onSubmit={form.handleSubmit(onSubmit)}>
          <div className="d-flex flex-column gap-3">
            <div>
              <Form.Label>Work Type Name</Form.Label>
              <Form.Control
                {...form.register('name')}
                isInvalid={!!form.formState.errors.name}
                placeholder="e.g. Laminate Entry"
              />
              <Form.Control.Feedback type="invalid">
                {form.formState.errors.name?.message}
              </Form.Control.Feedback>
            </div>
            <div>
              <Form.Label>Attachment option</Form.Label>
              <Form.Select
                value={form.watch('attachmentEnabled') ? 'yes' : 'no'}
                onChange={(e) =>
                  form.setValue('attachmentEnabled', e.target.value === 'yes', {
                    shouldValidate: true,
                  })
                }
              >
                <option value="no">No — attachments disabled</option>
                <option value="yes">Yes — attachments enabled</option>
              </Form.Select>
              <Form.Text muted>
                If Yes, admin can attach files when assigning, and task managers can
                upload attachments for this work type.
              </Form.Text>
            </div>
          </div>
          <div className="d-flex gap-2 mt-4">
            <Button type="submit" variant="primary" disabled={form.formState.isSubmitting}>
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
