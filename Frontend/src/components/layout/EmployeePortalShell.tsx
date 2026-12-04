'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { EmployeeSidebar } from './EmployeeSidebar';
import { Topbar } from './Topbar';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { getDashboardPath } from '@/lib/auth';

export function EmployeePortalShell({ children }: { children: React.ReactNode }) {
  const { user, loading, isEmployee } = useAuth();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const ready = !loading && !!user && isEmployee;

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace('/login');
      return;
    }
    if (!isEmployee) {
      router.replace(getDashboardPath(user));
    }
  }, [user, loading, isEmployee, router]);

  return (
    <div className="portal-shell">
      <EmployeeSidebar className={sidebarOpen ? 'show' : ''} />
      <div className="portal-main">
        <Topbar
          portalTitle="Featherfold"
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
