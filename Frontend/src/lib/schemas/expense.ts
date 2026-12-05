import { z } from 'zod';
import { ExpenseStatus } from '@/types';

export const expenseSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  expenseDate: z.string().min(1, 'Date is required'),
  summary: z.string().optional(),
  category: z.string().min(1, 'Category is required'),
  expenseAmount: z.number().min(0, 'Amount must be 0 or more'),
  employeeId: z.number().int().optional(),
  jobId: z.number().int().positive().optional().nullable(),
  status: z.nativeEnum(ExpenseStatus).optional(),
});

export const adminExpenseSchema = expenseSchema.extend({
  employeeId: z.number().int().min(1, 'Employee is required'),
});

export type ExpenseFormValues = z.infer<typeof expenseSchema>;

export const myExpenseSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  expenseDate: z.string().min(1, 'Date is required'),
  summary: z.string().optional(),
  category: z.string().min(1, 'Category is required'),
  expenseAmount: z.number().min(0.01, 'Amount must be greater than 0'),
  jobId: z.number().int().positive().optional().nullable(),
});

export type MyExpenseFormValues = z.infer<typeof myExpenseSchema>;
