import { EmployeePortalShell } from '@/components/layout/EmployeePortalShell';

export default function EmployeeLayout({ children }: { children: React.ReactNode }) {
  return <EmployeePortalShell>{children}</EmployeePortalShell>;
}