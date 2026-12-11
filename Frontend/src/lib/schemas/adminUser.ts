import { z } from 'zod';
import { UserStatus } from '@/types';

export const adminUserSchema = z
  .object({
    name: z.string().min(1, 'Name is required'),
    email: z.string().email(),
    mobile: z.string().min(1),
    username: z.string().min(1),
    password: z.string().optional(),
    confirmPassword: z.string().optional(),
    roleId: z.coerce.number().int().min(1),
    departmentId: z.coerce.number().int().optional().nullable(),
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

    // Role id 2 = ADMIN in seed; require department for non–super-admin
    if (Number(data.roleId) !== 1 && !data.departmentId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['departmentId'],
        message: 'Department is required for Admin users',
      });
    }
  });

export type AdminUserFormValues = z.infer<typeof adminUserSchema>;
