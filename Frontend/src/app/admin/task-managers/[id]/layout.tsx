import { RouteSuspense } from '@/components/layout/RouteSuspense';

export default function TaskManagerIdLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <RouteSuspense>{children}</RouteSuspense>;
}
