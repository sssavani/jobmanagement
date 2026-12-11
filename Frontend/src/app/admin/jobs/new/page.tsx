'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useFieldArray, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button, Card, Form, ListGroup } from 'react-bootstrap';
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
import { fetchJobTypes } from '@/lib/api/jobTypes';
import { createJob } from '@/lib/api/jobs';
import { uploadJobAttachment } from '@/lib/api/attachments';
import type { Customer, JobPriority, JobType, JobWorkType } from '@/types';
import { getApiErrorMessage } from '@/lib/errors';
import { formatCustomerLabel } from '@/lib/formatCustomer';

function sortedCatalogOptions(jobTypes: JobType[], jobTypeId: number) {
  const jt = jobTypes.find((t) => t.id === jobTypeId);
  return [...(jt?.options ?? [])].sort(
    (a, b) => a.sequence - b.sequence || a.id - b.id,
  );
}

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
  const [jobTypes, setJobTypes] = useState<JobType[]>([]);
  const [loadingMeta, setLoadingMeta] = useState(true);
  const [files, setFiles] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const form = useForm<CreateJobFormValues>({
    resolver: zodResolver(createJobSchema),
    defaultValues: {
      priority: 'MEDIUM' as JobPriority,
      createdAt: toDateTimeLocalValue(),
      workTypeIds: [],
      jobTypes: [{ jobTypeId: 0 as unknown as number, optionValues: [] }],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: 'jobTypes',
  });

  const selectedIds = form.watch('workTypeIds') ?? [];
  const watchedJobTypes =
    useWatch({ control: form.control, name: 'jobTypes' }) ?? [];

  useEffect(() => {
    (async () => {
      try {
        const [cust, types, jt] = await Promise.all([
          fetchCustomers({ limit: 100 }),
          fetchWorkTypes(),
          fetchJobTypes(),
        ]);
        setCustomers(cust.data);
        setWorkTypes(types.filter((t) => t.isActive));
        setJobTypes(jt);
      } catch (e) {
        toast.error(getApiErrorMessage(e));
      } finally {
        setLoadingMeta(false);
      }
    })();
  }, []);

  const syncJobTypeOptions = (index: number, jobTypeId: number) => {
    const options = sortedCatalogOptions(jobTypes, jobTypeId);
    form.setValue(
      `jobTypes.${index}.optionValues`,
      options.map((option) => ({ optionId: option.id, value: '' })),
      { shouldValidate: false },
    );
  };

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
        createdAt: new Date(values.createdAt).toISOString(),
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
            <div className="d-flex flex-column gap-3">
              <div>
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
              </div>
              <div>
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
              </div>
              {fields.map((field, index) => {
                const selectedJobTypeId = Number(
                  watchedJobTypes[index]?.jobTypeId || 0,
                );
                const entryOptions = sortedCatalogOptions(
                  jobTypes,
                  selectedJobTypeId,
                );
                const jobTypeName = jobTypes.find(
                  (t) => t.id === selectedJobTypeId,
                )?.name;
                const otherSelectedJobTypeIds = new Set(
                  watchedJobTypes
                    .map((entry, i) =>
                      i !== index ? Number(entry?.jobTypeId) : 0,
                    )
                    .filter((id) => id > 0),
                );

                return (
                  <div key={field.id}>
                    <div className="d-flex align-items-center justify-content-between">
                      <Form.Label className="mb-0">
                        Job Type{fields.length > 1 ? ` ${index + 1}` : ''}{' '}
                        <span className="text-danger">*</span>
                      </Form.Label>
                      <div className="d-flex gap-2">
                        {index === fields.length - 1 ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline-primary"
                            onClick={() =>
                              append({
                                jobTypeId: 0 as unknown as number,
                                optionValues: [],
                              })
                            }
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
                            aria-label={`Remove job type ${index + 1}`}
                          >
                            <i className="bi bi-trash" />
                          </Button>
                        ) : null}
                      </div>
                    </div>
                    <Form.Select
                      className="mt-2"
                      {...(() => {
                        const reg = form.register(
                          `jobTypes.${index}.jobTypeId`,
                          { valueAsNumber: true },
                        );
                        return {
                          ...reg,
                          onChange: (
                            e: React.ChangeEvent<HTMLSelectElement>,
                          ) => {
                            void reg.onChange(e);
                            syncJobTypeOptions(
                              index,
                              Number(e.target.value || 0),
                            );
                          },
                        };
                      })()}
                      isInvalid={
                        !!form.formState.errors.jobTypes?.[index]?.jobTypeId
                      }
                    >
                      <option value={0}>Select job type</option>
                      {jobTypes.map((jt) => (
                        <option
                          key={jt.id}
                          value={jt.id}
                          disabled={otherSelectedJobTypeIds.has(jt.id)}
                        >
                          {jt.name}
                        </option>
                      ))}
                    </Form.Select>
                    <Form.Control.Feedback type="invalid">
                      {
                        form.formState.errors.jobTypes?.[index]?.jobTypeId
                          ?.message
                      }
                    </Form.Control.Feedback>
                    {entryOptions.length > 0 ? (
                      <div className="job-type-options-section mt-3">
                        <div className="job-type-options-section__title">
                          {jobTypeName ?? 'Job Type Options'}
                        </div>
                        <div className="d-flex flex-column gap-3">
                          {entryOptions.map((option, optionIndex) => (
                            <div key={option.id}>
                              <Form.Label className="job-type-option-label">
                                {option.label}
                              </Form.Label>
                              <Form.Control
                                {...form.register(
                                  `jobTypes.${index}.optionValues.${optionIndex}.value`,
                                )}
                                placeholder={`Enter ${option.label.toLowerCase()}`}
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : null}
                  </div>
                );
              })}
              <div>
                <Form.Label>Remarks</Form.Label>
                <Form.Control as="textarea" rows={2} {...form.register('description')} />
              </div>
              <div>
                <Form.Label>Priority</Form.Label>
                <Form.Select {...form.register('priority')}>
                  {['LOW', 'MEDIUM', 'HIGH', 'URGENT'].map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </Form.Select>
              </div>
              <div>
                <Form.Label>
                  Created date & time <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control
                  type="datetime-local"
                  {...form.register('createdAt')}
                  isInvalid={!!form.formState.errors.createdAt}
                />
                <Form.Control.Feedback type="invalid">
                  {form.formState.errors.createdAt?.message}
                </Form.Control.Feedback>
              </div>
              <div>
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
              </div>
              <div>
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
              </div>
              <div>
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
              </div>

              <div>
                <Form.Label>Attachments</Form.Label>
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
              </div>
            </div>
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
