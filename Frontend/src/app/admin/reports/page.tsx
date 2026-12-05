'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';

export default function ReportsHubPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/admin/reports/jobs');
  }, [router]);

  return <LoadingSpinner />;
}
