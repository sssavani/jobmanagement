import { Gender, type Employee } from '@/types';

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api/v1';

export function defaultEmployeePhoto(gender?: Gender | null): string {
  return gender === Gender.FEMALE
    ? '/defaults/employee-female.svg'
    : '/defaults/employee-male.svg';
}

export function employeePhotoUrl(
  employee?: Pick<Employee, 'photoPath' | 'gender'> | null,
  previewUrl?: string | null,
): string {
  if (previewUrl) return previewUrl;
  if (employee?.photoPath) {
    return `${API_BASE}/uploads/${employee.photoPath.replace(/^\/+/, '')}`;
  }
  return defaultEmployeePhoto(employee?.gender);
}
