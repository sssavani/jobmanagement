import { z } from 'zod';

export const workTypeSchema = z.object({
  name: z.string().min(1, 'Work Type Name is required'),
  attachmentEnabled: z.boolean().default(false),
});

export type WorkTypeFormValues = z.infer<typeof workTypeSchema>;
