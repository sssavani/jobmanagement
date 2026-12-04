import { RouteSuspense } from '@/components/layout/RouteSuspense';

export default function CustomerIdLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <RouteSuspense>{children}</RouteSuspense>;
}
