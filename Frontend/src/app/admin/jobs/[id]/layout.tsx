import { RouteSuspense } from '@/components/layout/RouteSuspense';

export default function JobIdLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <RouteSuspense>{children}</RouteSuspense>;
}
