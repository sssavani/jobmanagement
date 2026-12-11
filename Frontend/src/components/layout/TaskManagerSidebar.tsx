'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BrandMark } from '@/components/ui/BrandMark';

const NAV = [
  { href: '/task-manager/dashboard', label: 'Dashboard', icon: 'bi-speedometer2' },
  { href: '/task-manager/my-work', label: 'My Work', icon: 'bi-hammer' },
  { href: '/task-manager/completed', label: 'Completed', icon: 'bi-check2-circle' },
  { href: '/task-manager/profile', label: 'Profile', icon: 'bi-person' },
] as const;

function isActivePath(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function TaskManagerSidebarFrame({
  className = '',
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <aside className={`portal-sidebar ${className}`}>
      <div className="sidebar-brand">
        <i className="bi bi-gear-wide-connected me-2 text-accent" />
        <BrandMark />
        <div className="small fw-normal opacity-75 mt-1">Task Manager Portal</div>
      </div>
      {children}
    </aside>
  );
}

function TaskManagerSidebarNav() {
  const pathname = usePathname();

  return (
    <nav className="sidebar-nav py-2 d-flex flex-column">
      {NAV.map((item) => {
        const active = isActivePath(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`nav-link ${active ? 'active' : ''}`}
          >
            <i className={`bi ${item.icon}`} />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

function TaskManagerSidebarFallback() {
  return (
    <nav className="sidebar-nav py-2 d-flex flex-column">
      {NAV.map((item) => (
        <Link key={item.href} href={item.href} className="nav-link">
          <i className={`bi ${item.icon}`} />
          {item.label}
        </Link>
      ))}
    </nav>
  );
}

export function TaskManagerSidebar({ className = '' }: { className?: string }) {
  return (
    <TaskManagerSidebarFrame className={className}>
      <Suspense fallback={<TaskManagerSidebarFallback />}>
        <TaskManagerSidebarNav />
      </Suspense>
    </TaskManagerSidebarFrame>
  );
}