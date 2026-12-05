import { z } from 'zod';
import { SalaryType, UserStatus } from '@/types';

export const employeeSchema = z
  .object({
    name: z.string().min(1),
    email: z.string().email(),
    mobile: z.string().min(1),
    department: z.string().optional(),
    designation: z.string().optional(),
    username: z.string().min(1),
    password: z.string().optional(),
    confirmPassword: z.string().optional(),
    status: z.nativeEnum(UserStatus).optional(),
    salaryType: z.nativeEnum(SalaryType).default(SalaryType.DAILY),
    salaryAmount: z.coerce.number().min(0),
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

export type EmployeeFormValues = z.infer<typeof employeeSchema>;
