import { z } from 'zod';
import { JobPriority, JobStatus } from '@/types';

const jobTypeEntrySchema = z.object({
  jobTypeId: z.coerce.number().int().min(1, 'Job Type is required'),
  optionValues: z
    .array(
      z.object({
        optionId: z.coerce.number(),
        value: z.string().optional(),
      }),
    )
    .optional(),
});

const jobTypesFieldSchema = z
  .array(jobTypeEntrySchema)
  .min(1, 'At least one Job Type is required')
  .superRefine((entries, ctx) => {
    const seen = new Set<number>();
    entries.forEach((entry, index) => {
      const id = entry.jobTypeId;
      if (id < 1) return;
      if (seen.has(id)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Each Job Type can only be selected once',
          path: [index, 'jobTypeId'],
        });
        return;
      }
      seen.add(id);
    });
  });

export const createJobSchema = z.object({
  customerId: z.coerce.number().int().min(1, 'Company Name is required'),
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional(),
  priority: z.nativeEnum(JobPriority).optional(),
  createdAt: z.string().min(1, 'Created date is required'),
  startDate: z.string().min(1, 'Start date is required'),
  dueDate: z.string().min(1, 'End date is required'),
  workTypeIds: z
    .array(z.coerce.number())
    .min(1, 'Work types is required'),
  jobTypes: jobTypesFieldSchema,
});

export type CreateJobFormValues = z.infer<typeof createJobSchema>;

export const updateJobSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional(),
  priority: z.nativeEnum(JobPriority).optional(),
  status: z.nativeEnum(JobStatus).optional(),
  startDate: z.string().min(1, 'Start date is required'),
  dueDate: z.string().min(1, 'End date is required'),
  jobTypes: jobTypesFieldSchema,
});

export type UpdateJobFormValues = z.infer<typeof updateJobSchema>;

export function toDateInputValue(value?: string | null): string {
  if (!value) return '';
  return value.slice(0, 10);
}

export function toDateTimeLocalValue(value?: string | Date | null): string {
  const date = value ? new Date(value) : new Date();
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
