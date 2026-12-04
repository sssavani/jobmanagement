import { z } from 'zod';
import { JobPriority, JobStatus } from '@/types';

export const createJobSchema = z.object({
  customerId: z.coerce.number().int().min(1, 'Select a customer'),
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional(),
  quantity: z.coerce.number().optional(),
  specifications: z.string().optional(),
  priority: z.nativeEnum(JobPriority).optional(),
  startDate: z.string().optional(),
  dueDate: z.string().optional(),
  workTypeIds: z.array(z.coerce.number()).min(1, 'Select at least one work type'),
});

export type CreateJobFormValues = z.infer<typeof createJobSchema>;

export const updateJobSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional(),
  quantity: z.coerce.number().optional(),
  specifications: z.string().optional(),
  priority: z.nativeEnum(JobPriority).optional(),
  status: z.nativeEnum(JobStatus).optional(),
  startDate: z.string().optional(),
  dueDate: z.string().optional(),
});

export type UpdateJobFormValues = z.infer<typeof updateJobSchema>;

export function toDateInputValue(value?: string | null): string {
  if (!value) return '';
  return value.slice(0, 10);
}