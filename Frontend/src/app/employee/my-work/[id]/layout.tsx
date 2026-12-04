import { RouteSuspense } from '@/components/layout/RouteSuspense';

export default function MyWorkIdLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <RouteSuspense>{children}</RouteSuspense>;
}