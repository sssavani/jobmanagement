import { api } from '@/lib/api';
import type {
  Attendance,
  AttendanceStatus,
  Employee,
  MonthlySalaryReportResponse,
  SalaryAdvance,
  SalaryPayment,
  SalaryPaymentMethod,
} from '@/types';

export async function fetchAttendanceEmployees() {
  const { data } = await api.get<Employee[]>('/salary/attendance/employees');
  return data;
}

export async function bulkMarkAttendance(payload: {
  date: string;
  status: AttendanceStatus;
  employeeIds: number[];
  remarks?: string;
}) {
  const { data } = await api.post<Attendance[]>(
    '/salary/attendance/bulk',
    payload,
  );
  return data;
}

export async function ensureDayAttendance(date: string) {
  const { data } = await api.post<{
    date: string;
    createdCount: number;
    created: Attendance[];
  }>('/salary/attendance/ensure-day', { date });
  return data;
}

export type AttendanceQuery = {
  from?: string;
  to?: string;
  employeeId?: number;
  status?: AttendanceStatus;
};

export async function fetchAttendance(query: AttendanceQuery = {}) {
  const { data } = await api.get<Attendance[]>('/salary/attendance', {
    params: query,
  });
  return data;
}

export async function deleteAttendance(id: number) {
  const { data } = await api.delete<{ success: boolean }>(
    `/salary/attendance/${id}`,
  );
  return data;
}

export type SalaryPaymentQuery = {
  employeeId?: number;
  year?: number;
  month?: number;
};

export async function fetchSalaryPayments(query: SalaryPaymentQuery = {}) {
  const { data } = await api.get<SalaryPayment[]>('/salary/payments', {
    params: query,
  });
  return data;
}

export async function createSalaryPayment(payload: {
  employeeId: number;
  year: number;
  month: number;
  amount: number;
  paymentMethod: SalaryPaymentMethod;
  paymentDate: string;
  notes?: string;
}) {
  const { data } = await api.post<SalaryPayment>('/salary/payments', payload);
  return data;
}

export async function deleteSalaryPayment(id: number) {
  const { data } = await api.delete<{ success: boolean }>(
    `/salary/payments/${id}`,
  );
  return data;
}

export async function fetchMonthlySalaryReport(query: {
  year: number;
  month: number;
  employeeId?: number;
}) {
  const { data } = await api.get<MonthlySalaryReportResponse>(
    '/salary/monthly-report',
    { params: query },
  );
  return data;
}

export type SalaryAdvanceQuery = {
  employeeId?: number;
  year?: number;
  month?: number;
};

export async function fetchSalaryAdvances(query: SalaryAdvanceQuery = {}) {
  const { data } = await api.get<SalaryAdvance[]>('/salary/advances', {
    params: query,
  });
  return data;
}

export async function createSalaryAdvance(payload: {
  employeeId: number;
  amount: number;
  description: string;
  advanceDate: string;
}) {
  const { data } = await api.post<SalaryAdvance>('/salary/advances', payload);
  return data;
}

export async function deleteSalaryAdvance(id: number) {
  const { data } = await api.delete<{ success: boolean }>(
    `/salary/advances/${id}`,
  );
  return data;
}

export type EmployeeSalaryStatusResponse = {
  year: number;
  month: number;
  summary: {
    presentDays: number;
    absentDays: number;
    salaryType: string;
    salaryAmount: number;
    payable: number;
    paid: number;
    advance: number;
    balance: number;
  };
  attendance: Attendance[];
  payments: Array<{
    id: number;
    year: number;
    month: number;
    amount: number;
    paymentMethod: SalaryPaymentMethod;
    paymentDate: string;
    notes?: string | null;
    createdAt?: string;
  }>;
  advances: Array<{
    id: number;
    amount: number;
    description: string;
    advanceDate: string;
    createdAt?: string;
  }>;
};

export async function fetchMySalaryStatus(query: {
  year: number;
  month: number;
}) {
  const { data } = await api.get<EmployeeSalaryStatusResponse>(
    '/employee/salary/status',
    { params: query },
  );
  return data;
}
