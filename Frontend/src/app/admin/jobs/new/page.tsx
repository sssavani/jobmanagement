'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button, Card, Col, Form, ListGroup, Row } from 'react-bootstrap';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { BackButton } from '@/components/ui/BackButton';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { SearchableMultiSelect } from '@/components/forms/SearchableMultiSelect';
import {
  createJobSchema,
  toDateTimeLocalValue,
  type CreateJobFormValues,
} from '@/lib/schemas/job';
import { fetchCustomers } from '@/lib/api/customers';
import { fetchWorkTypes } from '@/lib/api/workTypes';
import { createJob } from '@/lib/api/jobs';
import { uploadJobAttachment } from '@/lib/api/attachments';
import type { Customer, JobPriority, JobWorkType } from '@/types';
import { getApiErrorMessage } from '@/lib/errors';
import { formatCustomerLabel } from '@/lib/formatCustomer';

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function NewJobPage() {
  return (
    <Suspense fallback={<LoadingSpinner />}>
      <NewJobContent />
    </Suspense>
  );
}

function NewJobContent() {
  const router = useRouter();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [workTypes, setWorkTypes] = useState<JobWorkType[]>([]);
  const [loadingMeta, setLoadingMeta] = useState(true);
  const [files, setFiles] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const form = useForm<CreateJobFormValues>({
    resolver: zodResolver(createJobSchema),
    defaultValues: {
      priority: 'MEDIUM' as JobPriority,
      createdAt: toDateTimeLocalValue(),
      workTypeIds: [],
    },
  });

  const selectedIds = form.watch('workTypeIds') ?? [];

  useEffect(() => {
    (async () => {
      try {
        const [cust, types] = await Promise.all([
          fetchCustomers({ limit: 100 }),
          fetchWorkTypes(),
        ]);
        setCustomers(cust.data);
        setWorkTypes(types.filter((t) => t.isActive));
      } catch (e) {
        toast.error(getApiErrorMessage(e));
      } finally {
        setLoadingMeta(false);
      }
    })();
  }, []);

  const workTypeOptions = workTypes.map((wt) => ({
    value: wt.id,
    label: `${wt.sequence}. ${wt.name}`,
    searchText: `${wt.name} ${wt.code ?? ''}`,
  }));

  const addFiles = (list: FileList | null) => {
    if (!list?.length) return;
    const incoming = Array.from(list);
    setFiles((prev) => {
      const names = new Set(prev.map((f) => `${f.name}-${f.size}`));
      const merged = [...prev];
      for (const file of incoming) {
        const key = `${file.name}-${file.size}`;
        if (!names.has(key)) merged.push(file);
      }
      return merged;
    });
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const onSubmit = async (values: CreateJobFormValues) => {
    setSubmitting(true);
    try {
      const job = await createJob({
        ...values,
        createdAt: new Date(toDateTimeLocalValue()).toISOString(),
      });

      if (files.length) {
        let uploaded = 0;
        const failed: string[] = [];
        for (const file of files) {
          try {
            await uploadJobAttachment(job.id, file);
            uploaded += 1;
          } catch {
            failed.push(file.name);
          }
        }
        if (failed.length) {
          toast.warning(
            `Job created. ${uploaded} file(s) uploaded; failed: ${failed.join(', ')}`,
          );
        } else {
          toast.success(
            `Job created with ${uploaded} attachment${uploaded === 1 ? '' : 's'}`,
          );
        }
      } else {
        toast.success('Job created');
      }

      router.push(`/admin/jobs/${job.id}`);
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingMeta) return <LoadingSpinner />;

  return (
    <>
      <PageHeader
        title="Add job"
        subtitle="Select customer, work types, schedule, and attachments"
        actions={<BackButton href="/admin/jobs" />}
      />
      <Card className="border-0 shadow-sm">
        <Card.Body>
          <Form autoComplete="off" onSubmit={form.handleSubmit(onSubmit)}>
            <Row className="g-3">
              <Col md={6}>
                <Form.Label>
                  Company Name <span className="text-danger">*</span>
                </Form.Label>
                <Form.Select
                  {...form.register('customerId')}
                  isInvalid={!!form.formState.errors.customerId}
                >
                  <option value="">Select company</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {formatCustomerLabel(c)}
                    </option>
                  ))}
                </Form.Select>
                <Form.Control.Feedback type="invalid">
                  {form.formState.errors.customerId?.message}
                </Form.Control.Feedback>
                <Form.Label className="mt-3">Attachments</Form.Label>
                <Form.Control
                  type="file"
                  multiple
                  onChange={(e) => {
                    addFiles(e.target.files);
                    e.target.value = '';
                  }}
                />
                <Form.Text muted>
                  Optional. Upload artwork, documents, or reference files (multiple allowed).
                </Form.Text>
                {files.length > 0 ? (
                  <ListGroup className="mt-2">
                    {files.map((file, index) => (
                      <ListGroup.Item
                        key={`${file.name}-${file.size}-${index}`}
                        className="d-flex justify-content-between align-items-center"
                      >
                        <div>
                          <div className="fw-semibold">{file.name}</div>
                          <div className="small text-muted">
                            {formatFileSize(file.size)}
                            {file.type ? ` · ${file.type}` : ''}
                          </div>
                        </div>
                        <Button
                          size="sm"
                          variant="outline-danger"
                          type="button"
                          onClick={() => removeFile(index)}
                        >
                          Remove
                        </Button>
                      </ListGroup.Item>
                    ))}
                  </ListGroup>
                ) : null}
              </Col>
              <Col md={6}>
                <Form.Label>
                  Title <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control
                  {...form.register('title')}
                  isInvalid={!!form.formState.errors.title}
                />
                <Form.Control.Feedback type="invalid">
                  {form.formState.errors.title?.message}
                </Form.Control.Feedback>
              </Col>
              <Col md={6}>
                <Form.Label>
                  Start date <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control
                  type="date"
                  {...form.register('startDate')}
                  isInvalid={!!form.formState.errors.startDate}
                />
                <Form.Control.Feedback type="invalid">
                  {form.formState.errors.startDate?.message}
                </Form.Control.Feedback>
                <input type="hidden" {...form.register('createdAt')} />
              </Col>
              <Col md={6}>
                <Form.Label>
                  End date <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control
                  type="date"
                  {...form.register('dueDate')}
                  isInvalid={!!form.formState.errors.dueDate}
                />
                <Form.Control.Feedback type="invalid">
                  {form.formState.errors.dueDate?.message}
                </Form.Control.Feedback>
              </Col>
              <Col md={6}>
                <Form.Label>
                  Work types <span className="text-danger">*</span>
                </Form.Label>
                <SearchableMultiSelect
                  options={workTypeOptions}
                  value={selectedIds}
                  onChange={(next) =>
                    form.setValue('workTypeIds', next, { shouldValidate: true })
                  }
                  placeholder="Select work types"
                  searchPlaceholder="Search work types…"
                  isInvalid={!!form.formState.errors.workTypeIds}
                  emptyMessage="No work types match your search"
                />
                {form.formState.errors.workTypeIds ? (
                  <div className="invalid-feedback d-block">
                    {form.formState.errors.workTypeIds.message}
                  </div>
                ) : (
                  <Form.Text muted>
                    Search and select one or more work types for this job.
                  </Form.Text>
                )}
              </Col>
              <Col md={6}>
                <Form.Label>Priority</Form.Label>
                <Form.Select {...form.register('priority')}>
                  {['LOW', 'MEDIUM', 'HIGH', 'URGENT'].map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </Form.Select>
              </Col>
              <Col xs={12}>
                <Form.Label>Remarks</Form.Label>
                <Form.Control as="textarea" rows={2} {...form.register('description')} />
              </Col>
            </Row>
            <div className="d-flex gap-2 mt-4">
              <Button type="submit" disabled={submitting || form.formState.isSubmitting}>
                {submitting
                  ? files.length
                    ? 'Adding & uploading…'
                    : 'Adding…'
                  : 'Add job'}
              </Button>
              <Button
                variant="outline-secondary"
                type="button"
                disabled={submitting}
                onClick={() => router.push('/admin/jobs')}
              >
                Back
              </Button>
            </div>
          </Form>
        </Card.Body>
      </Card>
    </>
  );
}
