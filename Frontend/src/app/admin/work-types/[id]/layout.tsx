import { RouteSuspense } from '@/components/layout/RouteSuspense';

export default function WorkTypeIdLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <RouteSuspense>{children}</RouteSuspense>;
}
