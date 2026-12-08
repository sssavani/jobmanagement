'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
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
import type { Job, JobWorkTask, JobWorkType } from '@/types';
import { JobPriority, JobStatus } from '@/types';
import { getApiErrorMessage } from '@/lib/errors';
import { formatCustomerLabel } from '@/lib/formatCustomer';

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
  const [selectedNewTypeIds, setSelectedNewTypeIds] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const form = useForm<UpdateJobFormValues>({
    resolver: zodResolver(updateJobSchema),
  });

  const existingTypeIds = useMemo(
    () => new Set(tasks.map((t) => t.jobWorkTypeId)),
    [tasks],
  );

  useEffect(() => {
    if (!jobId) return;
    (async () => {
      try {
        const [data, jobTasks, types] = await Promise.all([
          fetchJob(jobId),
          fetchJobWorkTasks(jobId),
          fetchWorkTypes(),
        ]);
        setJob(data);
        setTasks(jobTasks);
        setWorkTypes(types.filter((t) => t.isActive));
        form.reset({
          title: data.title,
          description: data.description ?? '',
          quantity: Number(data.quantity ?? 1),
          specifications: data.specifications ?? '',
          priority: data.priority,
          status: data.status,
          startDate: toDateInputValue(data.startDate),
          dueDate: toDateInputValue(data.dueDate),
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
          <Form onSubmit={form.handleSubmit(onSubmit)}>
            <div className="row g-3">
              <div className="col-md-6">
                <Form.Label>Job number</Form.Label>
                <Form.Control value={job.jobNumber} disabled />
              </div>
              <div className="col-md-6">
                <Form.Label>Customer</Form.Label>
                <Form.Control value={formatCustomerLabel(job.customer)} disabled />
              </div>
              <div className="col-md-6">
                <Form.Label>Title</Form.Label>
                <Form.Control
                  {...form.register('title')}
                  isInvalid={!!form.formState.errors.title}
                />
                <Form.Control.Feedback type="invalid">
                  {form.formState.errors.title?.message}
                </Form.Control.Feedback>
              </div>
              <div className="col-md-6">
                <Form.Label>Quantity</Form.Label>
                <Form.Control type="number" step="0.01" {...form.register('quantity')} />
              </div>
              <div className="col-md-6">
                <Form.Label>Description</Form.Label>
                <Form.Control as="textarea" rows={2} {...form.register('description')} />
              </div>
              <div className="col-md-6">
                <Form.Label>Specifications</Form.Label>
                <Form.Control as="textarea" rows={2} {...form.register('specifications')} />
              </div>
              <div className="col-md-6">
                <Form.Label>Priority</Form.Label>
                <Form.Select {...form.register('priority')}>
                  {Object.values(JobPriority).map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </Form.Select>
              </div>
              <div className="col-md-6">
                <Form.Label>Status</Form.Label>
                <Form.Select {...form.register('status')}>
                  {Object.values(JobStatus).map((s) => (
                    <option key={s} value={s}>
                      {s.replace(/_/g, ' ')}
                    </option>
                  ))}
                </Form.Select>
              </div>
              <div className="col-md-6">
                <Form.Label>Start date</Form.Label>
                <Form.Control type="date" {...form.register('startDate')} />
              </div>
              <div className="col-md-6">
                <Form.Label>Due date</Form.Label>
                <Form.Control type="date" {...form.register('dueDate')} />
              </div>

              <div className="col-md-6">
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
