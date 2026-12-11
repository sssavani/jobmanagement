'use client';

import { useEffect, useState } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button, Card, Form } from 'react-bootstrap';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { jobTypeSchema, type JobTypeFormValues } from '@/lib/schemas/jobType';

type JobTypeFormProps = {
  initialValues?: Partial<JobTypeFormValues>;
  isEdit?: boolean;
  onSubmit: (values: JobTypeFormValues) => Promise<void>;
  onCancel: () => void;
};

export function JobTypeForm(props: JobTypeFormProps) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return <LoadingSpinner />;
  return <JobTypeFormInner {...props} />;
}

function JobTypeFormInner({
  initialValues,
  isEdit = false,
  onSubmit,
  onCancel,
}: JobTypeFormProps) {
  const form = useForm<JobTypeFormValues>({
    resolver: zodResolver(jobTypeSchema),
    defaultValues: {
      name: '',
      options: [{ label: '' }],
      ...initialValues,
      options:
        initialValues?.options && initialValues.options.length > 0
          ? initialValues.options
          : [{ label: '' }],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: 'options',
  });

  const save = async (values: JobTypeFormValues) => {
    const options = (values.options ?? [])
      .map((o) => ({ label: o.label.trim() }))
      .filter((o) => o.label.length > 0);
    await onSubmit({ ...values, options });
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
                placeholder="e.g. Standard"
              />
              <Form.Control.Feedback type="invalid">
                {form.formState.errors.name?.message}
              </Form.Control.Feedback>
            </div>

            {fields.map((field, index) => (
              <div key={field.id}>
                <div className="d-flex align-items-center justify-content-between">
                  <Form.Label className="mb-0">
                    Label{fields.length > 1 ? ` ${index + 1}` : ''}
                  </Form.Label>
                  <div className="d-flex gap-2">
                    {index === fields.length - 1 ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline-primary"
                        onClick={() => append({ label: '' })}
                      >
                        <i className="bi bi-plus-lg me-1" />
                        Add more
                      </Button>
                    ) : null}
                    {fields.length > 1 ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline-danger"
                        onClick={() => remove(index)}
                        aria-label={`Remove label ${index + 1}`}
                      >
                        <i className="bi bi-trash" />
                      </Button>
                    ) : null}
                  </div>
                </div>
                <Form.Control
                  className="mt-2"
                  {...form.register(`options.${index}.label`)}
                  placeholder={
                    index === 0
                      ? 'e.g. Size'
                      : index === 1
                        ? 'e.g. No. of item'
                        : 'Option label'
                  }
                />
              </div>
            ))}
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
