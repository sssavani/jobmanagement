'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getAccessToken, getDashboardPath, getStoredUser } from '@/lib/auth';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';

export default function HomePage() {
  const router = useRouter();

  useEffect(() => {
    const token = getAccessToken();
    const user = getStoredUser();
    if (token && user) {
      router.replace(getDashboardPath(user));
    } else {
      router.replace('/login');
    }
  }, [router]);

  return <LoadingSpinner label="Redirecting…" />;
}