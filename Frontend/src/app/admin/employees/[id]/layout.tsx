import { RouteSuspense } from '@/components/layout/RouteSuspense';

export default function EmployeeIdLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <RouteSuspense>{children}</RouteSuspense>;
}
