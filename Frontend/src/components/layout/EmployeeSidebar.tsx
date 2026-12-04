'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const NAV = [
  { href: '/employee/dashboard', label: 'Dashboard', icon: 'bi-speedometer2' },
  { href: '/employee/my-work', label: 'My Work', icon: 'bi-hammer' },
  { href: '/employee/completed', label: 'Completed', icon: 'bi-check2-circle' },
  { href: '/employee/profile', label: 'Profile', icon: 'bi-person' },
];

function EmployeeSidebarFrame({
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
        Featherfold
        <div className="small fw-normal opacity-75 mt-1">Employee Portal</div>
      </div>
      {children}
    </aside>
  );
}

function EmployeeSidebarNav() {
  const pathname = usePathname();

  return (
    <nav className="sidebar-nav py-2 d-flex flex-column">
      {NAV.map((item) => {
        const active =
          pathname === item.href || pathname.startsWith(`${item.href}/`);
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

function EmployeeSidebarFallback() {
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

export function EmployeeSidebar({ className = '' }: { className?: string }) {
  return (
    <EmployeeSidebarFrame className={className}>
      <Suspense fallback={<EmployeeSidebarFallback />}>
        <EmployeeSidebarNav />
      </Suspense>
    </EmployeeSidebarFrame>
  );
}
