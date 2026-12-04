'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Nav } from 'react-bootstrap';
import { useAuth } from '@/contexts/AuthContext';

const NAV = [
  { href: '/admin/dashboard', label: 'Dashboard', icon: 'bi-speedometer2' },
  { href: '/admin/customers', label: 'Customer', icon: 'bi-building' },
  { href: '/admin/jobs', label: 'Job', icon: 'bi-briefcase' },
  { href: '/admin/employees', label: 'Employee', icon: 'bi-people' },
  { href: '/admin/assignments', label: 'Assignment', icon: 'bi-person-check' },
  { href: '/admin/work-types', label: 'Work Types', icon: 'bi-list-check' },
  { href: '/admin/reports', label: 'Reports', icon: 'bi-graph-up' },
  { href: '/admin/admin-users', label: 'Admin Users', icon: 'bi-shield-lock', superOnly: true },
];

function AdminSidebarFrame({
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
        <div className="small fw-normal opacity-75 mt-1">Admin Portal</div>
      </div>
      {children}
    </aside>
  );
}

function AdminSidebarNav() {
  const pathname = usePathname();
  const { isSuperAdmin } = useAuth();

  return (
    <Nav className="flex-column sidebar-nav py-2">
      {NAV.filter((item) => !item.superOnly || isSuperAdmin).map((item) => {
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
    </Nav>
  );
}

function AdminSidebarFallback() {
  const { isSuperAdmin } = useAuth();

  return (
    <Nav className="flex-column sidebar-nav py-2">
      {NAV.filter((item) => !item.superOnly || isSuperAdmin).map((item) => (
        <Link key={item.href} href={item.href} className="nav-link">
          <i className={`bi ${item.icon}`} />
          {item.label}
        </Link>
      ))}
    </Nav>
  );
}

export function AdminSidebar({ className = '' }: { className?: string }) {
  return (
    <AdminSidebarFrame className={className}>
      <Suspense fallback={<AdminSidebarFallback />}>
        <AdminSidebarNav />
      </Suspense>
    </AdminSidebarFrame>
  );
}
