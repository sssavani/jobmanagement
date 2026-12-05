import { z } from 'zod';
import { StockMovementType } from '@/types';

const optionalJobId = z.preprocess((value) => {
  if (value === '' || value === null || value === undefined) return null;
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : null;
}, z.number().int().nullable());

export const stockMovementSchema = z
  .object({
    stockItemId: z.coerce.number().int().min(1, 'Stock item is required'),
    type: z.nativeEnum(StockMovementType),
    quantity: z.coerce.number().min(0.01, 'Quantity must be greater than 0'),
    jobId: optionalJobId,
    movedAt: z.string().min(1, 'Date is required'),
    remarks: z.string().optional(),
  })
  .superRefine((values, ctx) => {
    if (values.type === StockMovementType.JOB_USE && !values.jobId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Job is required for stock use',
        path: ['jobId'],
      });
    }
  });

export type StockMovementFormValues = z.infer<typeof stockMovementSchema>;
