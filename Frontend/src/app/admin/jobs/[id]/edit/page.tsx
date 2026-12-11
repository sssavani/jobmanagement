'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useFieldArray, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button, Card, Form } from 'react-bootstrap';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { BackButton } from '@/components/ui/BackButton';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { SearchableMultiSelect } from '@/components/forms/SearchableMultiSelect';
import {
  toDateInputValue,
  updateJobSchema,
  type UpdateJobFormValues,
} from '@/lib/schemas/job';
import { fetchJob, updateJob } from '@/lib/api/jobs';
import { addJobWorkTask, fetchJobWorkTasks } from '@/lib/api/tasks';
import { fetchWorkTypes } from '@/lib/api/workTypes';
import { fetchJobTypes } from '@/lib/api/jobTypes';
import type { Job, JobType, JobWorkTask, JobWorkType } from '@/types';
import { JobPriority, JobStatus } from '@/types';
import { getApiErrorMessage } from '@/lib/errors';
import { formatCustomerLabel } from '@/lib/formatCustomer';

function sortedCatalogOptions(jobTypes: JobType[], jobTypeId: number) {
  const jt = jobTypes.find((t) => t.id === jobTypeId);
  return [...(jt?.options ?? [])].sort(
    (a, b) => a.sequence - b.sequence || a.id - b.id,
  );
}

function mapSingleJobTypeToForm(
  jtOnJob: NonNullable<Job['jobTypes']>[number],
  jobTypesCatalog: JobType[],
): UpdateJobFormValues['jobTypes'][number] {
  const savedValues = new Map(
    (jtOnJob.optionValues ?? []).map((o) => [
      o.jobTypeOptionId ?? 0,
      o.value,
    ]),
  );
  const catalogJt = jobTypesCatalog.find((t) => t.id === jtOnJob.id);
  const options = [...(catalogJt?.options ?? jtOnJob.options ?? [])].sort(
    (a, b) => a.sequence - b.sequence || a.id - b.id,
  );
  return {
    jobTypeId: jtOnJob.id,
    optionValues: options.map((option) => ({
      optionId: option.id,
      value: savedValues.get(option.id) ?? '',
    })),
  };
}

function mapJobTypesToForm(
  data: Job,
  jobTypesCatalog: JobType[],
): UpdateJobFormValues['jobTypes'] {
  if (data.jobTypes?.length) {
    return data.jobTypes.map((jt) =>
      mapSingleJobTypeToForm(jt, jobTypesCatalog),
    );
  }
  if (data.jobTypeId) {
    const savedValues = new Map(
      (data.optionValues ?? []).map((o) => [
        o.jobTypeOptionId ?? 0,
        o.value,
      ]),
    );
    const catalogJt = jobTypesCatalog.find((t) => t.id === data.jobTypeId);
    const options = [...(catalogJt?.options ?? data.jobType?.options ?? [])].sort(
      (a, b) => a.sequence - b.sequence || a.id - b.id,
    );
    return [
      {
        jobTypeId: data.jobTypeId,
        optionValues: options.map((option) => ({
          optionId: option.id,
          value: savedValues.get(option.id) ?? '',
        })),
      },
    ];
  }
  return [{ jobTypeId: 0 as unknown as number, optionValues: [] }];
}

export default function EditJobPage() {
  return (
    <Suspense fallback={<LoadingSpinner />}>
      <EditJobContent />
    </Suspense>
  );
}

function EditJobContent() {
  const params = useParams();
  const router = useRouter();
  const jobId = Number(params.id);
  const [job, setJob] = useState<Job | null>(null);
  const [tasks, setTasks] = useState<JobWorkTask[]>([]);
  const [workTypes, setWorkTypes] = useState<JobWorkType[]>([]);
  const [jobTypes, setJobTypes] = useState<JobType[]>([]);
  const [selectedNewTypeIds, setSelectedNewTypeIds] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const form = useForm<UpdateJobFormValues>({
    resolver: zodResolver(updateJobSchema),
    defaultValues: {
      jobTypes: [{ jobTypeId: 0 as unknown as number, optionValues: [] }],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: 'jobTypes',
  });

  const watchedJobTypes =
    useWatch({ control: form.control, name: 'jobTypes' }) ?? [];

  const existingTypeIds = useMemo(
    () => new Set(tasks.map((t) => t.jobWorkTypeId)),
    [tasks],
  );

  const syncJobTypeOptions = (index: number, jobTypeId: number) => {
    const options = sortedCatalogOptions(jobTypes, jobTypeId);
    const current = form.getValues(`jobTypes.${index}.optionValues`) ?? [];
    const currentMap = new Map(
      current.map((o) => [Number(o.optionId), o.value ?? '']),
    );
    form.setValue(
      `jobTypes.${index}.optionValues`,
      options.map((option) => ({
        optionId: option.id,
        value: currentMap.get(option.id) ?? '',
      })),
      { shouldValidate: false },
    );
  };

  useEffect(() => {
    if (!jobId) return;
    (async () => {
      try {
        const [data, jobTasks, types, jt] = await Promise.all([
          fetchJob(jobId),
          fetchJobWorkTasks(jobId),
          fetchWorkTypes(),
          fetchJobTypes(),
        ]);
        setJob(data);
        setTasks(jobTasks);
        setWorkTypes(types.filter((t) => t.isActive));
        setJobTypes(jt);
        form.reset({
          title: data.title,
          description: data.description ?? '',
          priority: data.priority,
          status: data.status,
          startDate: toDateInputValue(data.startDate),
          dueDate: toDateInputValue(data.dueDate),
          jobTypes: mapJobTypesToForm(data, jt),
        });
      } catch (e) {
        toast.error(getApiErrorMessage(e));
        router.push('/admin/jobs');
      } finally {
        setLoading(false);
      }
    })();
  }, [jobId, form, router]);

  const workTypeOptions = useMemo(
    () =>
      workTypes.map((wt) => ({
        value: wt.id,
        label: `${wt.sequence}. ${wt.name}`,
        searchText: `${wt.name} ${wt.code ?? ''}`,
        disabled: existingTypeIds.has(wt.id),
      })),
    [workTypes, existingTypeIds],
  );

  const selectedWorkTypeIds = useMemo(
    () => [...existingTypeIds, ...selectedNewTypeIds],
    [existingTypeIds, selectedNewTypeIds],
  );

  const onWorkTypesChange = (next: number[]) => {
    setSelectedNewTypeIds(
      next.filter((id) => !existingTypeIds.has(id)),
    );
  };

  const onSubmit = async (values: UpdateJobFormValues) => {
    setSaving(true);
    try {
      await updateJob(jobId, {
        ...values,
        startDate: values.startDate || undefined,
        dueDate: values.dueDate || undefined,
      });

      if (selectedNewTypeIds.length) {
        let added = 0;
        const failed: string[] = [];
        for (const typeId of selectedNewTypeIds) {
          try {
            await addJobWorkTask(jobId, typeId);
            added += 1;
          } catch (e) {
            const wt = workTypes.find((t) => t.id === typeId);
            failed.push(wt?.name ?? String(typeId));
            toast.error(getApiErrorMessage(e));
          }
        }
        if (failed.length) {
          toast.warning(
            `Job saved. Added ${added} work type(s); failed: ${failed.join(', ')}`,
          );
        } else {
          toast.success(
            `Job updated and ${added} work type${added === 1 ? '' : 's'} added`,
          );
        }
      } else {
        toast.success('Job updated');
      }

      router.push(`/admin/jobs/${jobId}`);
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner />;
  if (!job) return null;

  return (
    <>
      <PageHeader
        title={`Edit ${job.jobNumber}`}
        subtitle={formatCustomerLabel(job.customer)}
        actions={
          <>
            <BackButton href="/admin/jobs" />
            <Link href={`/admin/jobs/${job.id}`} className="btn btn-outline-secondary">
              View details
            </Link>
          </>
        }
      />
      <Card className="border-0 shadow-sm">
        <Card.Body>
          <Form autoComplete="off" onSubmit={form.handleSubmit(onSubmit)}>
            <div className="d-flex flex-column gap-3">
              <div>
                <Form.Label>Job number</Form.Label>
                <Form.Control value={job.jobNumber} disabled />
              </div>
              <div>
                <Form.Label>Company Name</Form.Label>
                <Form.Control value={formatCustomerLabel(job.customer)} disabled />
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
                  {Object.values(JobPriority).map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </Form.Select>
              </div>
              <div>
                <Form.Label>Status</Form.Label>
                <Form.Select {...form.register('status')}>
                  {Object.values(JobStatus).map((s) => (
                    <option key={s} value={s}>
                      {s.replace(/_/g, ' ')}
                    </option>
                  ))}
                </Form.Select>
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
                <Form.Label>Work types</Form.Label>
                <Form.Text className="d-block mb-2">
                  Existing work types stay on the job and cannot be removed. Search and add new ones.
                </Form.Text>
                <SearchableMultiSelect
                  options={workTypeOptions}
                  value={selectedWorkTypeIds}
                  onChange={onWorkTypesChange}
                  lockedValues={[...existingTypeIds]}
                  placeholder="Select work types to add"
                  searchPlaceholder="Search work types…"
                  emptyMessage="No work types match your search"
                />
                {selectedNewTypeIds.length > 0 ? (
                  <div className="small text-success mt-2">
                    {selectedNewTypeIds.length} new work type(s) will be added on save.
                  </div>
                ) : null}
              </div>
            </div>
            <div className="d-flex gap-2 mt-4">
              <Button type="submit" disabled={saving || form.formState.isSubmitting}>
                {saving ? 'Saving…' : 'Save changes'}
              </Button>
              <Button
                variant="outline-secondary"
                type="button"
                disabled={saving}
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
