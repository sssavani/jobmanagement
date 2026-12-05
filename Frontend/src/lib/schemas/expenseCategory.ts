import { z } from 'zod';

export const expenseCategorySchema = z.object({
  name: z.string().min(1, 'Name is required'),
  code: z
    .string()
    .min(1, 'Code is required')
    .regex(/^[A-Za-z0-9_ -]+$/, 'Use letters, numbers, spaces, - or _'),
  sequence: z.coerce.number().int().min(0).optional(),
  description: z.string().optional(),
  isActive: z.boolean().optional(),
});

export type ExpenseCategoryFormValues = z.infer<typeof expenseCategorySchema>;
