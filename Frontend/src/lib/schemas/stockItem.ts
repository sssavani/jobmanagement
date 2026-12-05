import { z } from 'zod';

export const stockItemSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  code: z
    .string()
    .min(1, 'Code is required')
    .regex(/^[A-Za-z0-9_ -]+$/, 'Use letters, numbers, spaces, - or _'),
  unit: z.string().min(1, 'Unit is required'),
  description: z.string().optional(),
  isActive: z.boolean().optional(),
});

export type StockItemFormValues = z.infer<typeof stockItemSchema>;
