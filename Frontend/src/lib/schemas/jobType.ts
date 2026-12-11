import { z } from 'zod';

export const jobTypeSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  options: z
    .array(
      z.object({
        label: z.string(),
      }),
    )
    .default([{ label: '' }]),
});

export type JobTypeFormValues = z.infer<typeof jobTypeSchema>;
