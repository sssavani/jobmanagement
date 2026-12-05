'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';

/** Expenses are created by employees; admin only reviews/edits. */
export default function NewExpensePage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/admin/expenses');
  }, [router]);

  return <LoadingSpinner label="Redirecting…" />;
}
