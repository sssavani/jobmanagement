import { z } from 'zod';
import { Gender, SalaryType, UserStatus } from '@/types';

export const employeeSchema = z.object({
  name: z.string().min(1),
  mobile: z.string().min(1),
  gender: z.nativeEnum(Gender),
  joiningDate: z.string().min(1, 'Joining date is required'),
  status: z.nativeEnum(UserStatus).optional(),
  salaryType: z.nativeEnum(SalaryType).default(SalaryType.DAILY),
  salaryAmount: z.coerce.number().min(0),
});

export type EmployeeFormValues = z.infer<typeof employeeSchema>;

export function toDateInputValue(value?: string | null): string {
  if (!value) return '';
  return value.slice(0, 10);
}

export function todayDateInputValue(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}
