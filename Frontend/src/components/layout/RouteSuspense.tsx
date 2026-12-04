import { Suspense } from 'react';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';

export function RouteSuspense({ children }: { children: React.ReactNode }) {
  return <Suspense fallback={<LoadingSpinner />}>{children}</Suspense>;
}
