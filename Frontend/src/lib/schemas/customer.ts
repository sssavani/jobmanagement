import { z } from 'zod';
import { UserStatus } from '@/types';

export const customerSchema = z
  .object({
    companyName: z.string().min(1, 'Company Name is required'),
    username: z.string().min(1, 'Username is required'),
    password: z.string().optional(),
    confirmPassword: z.string().optional(),
    status: z.nativeEnum(UserStatus).optional(),
  })
  .superRefine((data, ctx) => {
    const password = data.password?.trim() ?? '';
    const confirm = data.confirmPassword?.trim() ?? '';

    if (password || confirm) {
      if (password.length < 8) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['password'],
          message: 'Password must be at least 8 characters',
        });
      }
      if (password !== confirm) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['confirmPassword'],
          message: 'Passwords do not match',
        });
      }
    }
  });

export type CustomerFormValues = z.infer<typeof customerSchema>;
