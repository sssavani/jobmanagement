'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BrandMark } from '@/components/ui/BrandMark';

const NAV = [
  { href: '/customer/dashboard', label: 'Dashboard', icon: 'bi-speedometer2' },
  { href: '/customer/jobs', label: 'My Jobs', icon: 'bi-briefcase' },
];

function CustomerSidebarFrame({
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
        <div className="small fw-normal opacity-75 mt-1">Customer Portal</div>
      </div>
      {children}
    </aside>
  );
}

function CustomerSidebarNav() {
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

function CustomerSidebarFallback() {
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

export function CustomerSidebar({ className = '' }: { className?: string }) {
  return (
    <CustomerSidebarFrame className={className}>
      <Suspense fallback={<CustomerSidebarFallback />}>
        <CustomerSidebarNav />
      </Suspense>
    </CustomerSidebarFrame>
  );
}
