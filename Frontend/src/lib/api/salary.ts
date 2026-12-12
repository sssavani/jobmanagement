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

export type SlipLanguage = 'en' | 'gu' | 'hi';

export const SLIP_LANGUAGE_OPTIONS: { value: SlipLanguage; label: string }[] = [
  { value: 'en', label: 'English' },
  { value: 'gu', label: 'Gujarati' },
  { value: 'hi', label: 'Hindi' },
];

/** Downloads the salary slip PDF for a payment in the browser. */
export async function downloadSalarySlip(
  paymentId: number,
  lang: SlipLanguage = 'en',
) {
  const res = await api.get<Blob>(`/salary/payments/${paymentId}/slip`, {
    params: { lang },
    responseType: 'blob',
  });
  const disposition = String(res.headers['content-disposition'] ?? '');
  const match = /filename="?([^";]+)"?/i.exec(disposition);
  const baseName = match?.[1] ?? `salary-slip-${paymentId}.pdf`;
  const fileName = lang === 'en' ? baseName : baseName.replace(/\.pdf$/i, `-${lang}.pdf`);

  const url = URL.createObjectURL(
    new Blob([res.data], { type: 'application/pdf' }),
  );
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

/** Opens the browser print dialog for the salary slip PDF of a payment. */
export async function printSalarySlip(
  paymentId: number,
  lang: SlipLanguage = 'en',
) {
  const res = await api.get<Blob>(`/salary/payments/${paymentId}/slip`, {
    params: { lang },
    responseType: 'blob',
  });
  const url = URL.createObjectURL(
    new Blob([res.data], { type: 'application/pdf' }),
  );

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.src = url;

  const cleanup = () => {
    setTimeout(() => {
      iframe.remove();
      URL.revokeObjectURL(url);
    }, 60_000);
  };

  iframe.onload = () => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } catch {
      // Some browsers block printing from an embedded PDF; open it instead.
      window.open(url, '_blank');
    }
    cleanup();
  };
  document.body.appendChild(iframe);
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
  description?: string;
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
    overtimeHours?: number;
    overtime?: number;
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
