'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { CustomerSidebar } from './CustomerSidebar';
import { Topbar } from './Topbar';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { getDashboardPath } from '@/lib/auth';
import { BrandMark } from '@/components/ui/BrandMark';

export function CustomerPortalShell({ children }: { children: React.ReactNode }) {
  const { user, loading, isCustomer } = useAuth();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const ready = !loading && !!user && isCustomer;

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace('/login');
      return;
    }
    if (!isCustomer) {
      router.replace(getDashboardPath(user));
    }
  }, [user, loading, isCustomer, router]);

  return (
    <div className="portal-shell">
      <CustomerSidebar className={sidebarOpen ? 'show' : ''} />
      <div className="portal-main">
        <Topbar
          portalTitle={<BrandMark />}
          onMenuToggle={() => setSidebarOpen((v) => !v)}
        />
        <main className="portal-content">
          {!ready && <LoadingSpinner label="Checking access…" />}
          <div hidden={!ready}>{children}</div>
        </main>
      </div>
    </div>
  );
}
