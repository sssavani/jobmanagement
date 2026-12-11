'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { EmployeeSidebar } from './EmployeeSidebar';
import { Topbar } from './Topbar';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { PageHeader } from '@/components/ui/PageHeader';
import { BrandMark } from '@/components/ui/BrandMark';

export function EmployeePortalShell({ children }: { children: React.ReactNode }) {
  const { user, loading, isEmployee } = useAuth();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const denied = !loading && !!user && !isEmployee;
  const ready = !loading && !!user && isEmployee;

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace('/login');
    }
  }, [user, loading, router]);

  if (denied) {
    return (
      <main className="portal-content p-4">
        <PageHeader
          title="Access denied"
          subtitle="The employee portal is no longer available for login. Use the task manager portal for assigned work."
        />
      </main>
    );
  }

  return (
    <div className="portal-shell">
      <EmployeeSidebar className={sidebarOpen ? 'show' : ''} />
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