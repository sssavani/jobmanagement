'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Nav } from 'react-bootstrap';
import { useAuth } from '@/contexts/AuthContext';

type NavChild = { href: string; label: string };
type NavItem = {
  href?: string;
  label: string;
  icon: string;
  superOnly?: boolean;
  children?: NavChild[];
};

const NAV: NavItem[] = [
  { href: '/admin/dashboard', label: 'Dashboard', icon: 'bi-speedometer2' },
  { href: '/admin/customers', label: 'Customer', icon: 'bi-building' },
  { href: '/admin/jobs', label: 'Job', icon: 'bi-briefcase' },
  { href: '/admin/employees', label: 'Employee', icon: 'bi-people' },
  { href: '/admin/assignments', label: 'Assignment', icon: 'bi-person-check' },
  {
    label: 'Salary',
    icon: 'bi-cash-stack',
    superOnly: true,
    children: [
      { href: '/admin/salary/attendance', label: 'Attendance' },
      { href: '/admin/salary/payments', label: 'Payments' },
      { href: '/admin/salary/advances', label: 'Advance' },
      { href: '/admin/reports/salary', label: 'Monthly report' },
    ],
  },
  {
    label: 'Finance',
    icon: 'bi-wallet2',
    children: [
      { href: '/admin/finance/credits', label: 'Cash Credits' },
      { href: '/admin/expenses', label: 'Expenses' },
      { href: '/admin/finance/categories', label: 'Expense Categories' },
      { href: '/admin/finance/returns', label: 'Cash Returns' },
    ],
  },
  {
    label: 'Stock',
    icon: 'bi-box-seam',
    children: [
      { href: '/admin/stock/items', label: 'Stock Items' },
      { href: '/admin/stock/entries', label: 'Stock Entry' },
      { href: '/admin/stock/wastage', label: 'Wastage' },
    ],
  },
  { href: '/admin/work-types', label: 'Work Types', icon: 'bi-list-check' },
  {
    label: 'Reports',
    icon: 'bi-graph-up',
    children: [
      { href: '/admin/reports/jobs', label: 'Job' },
      { href: '/admin/reports/employees', label: 'Employee' },
      { href: '/admin/reports/expenses', label: 'Expense' },
      { href: '/admin/reports/stock', label: 'Stock' },
    ],
  },
  { href: '/admin/admin-users', label: 'Admin Users', icon: 'bi-shield-lock', superOnly: true },
];

function isActivePath(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function groupActive(pathname: string, item: NavItem) {
  if (item.href) return isActivePath(pathname, item.href);
  return (item.children ?? []).some((c) => isActivePath(pathname, c.href));
}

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
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});

  const items = NAV.filter((item) => !item.superOnly || isSuperAdmin);

  return (
    <Nav className="flex-column sidebar-nav py-2">
      {items.map((item) => {
        if (item.children?.length) {
          const active = groupActive(pathname, item);
          const open = openGroups[item.label] ?? active;
          return (
            <div key={item.label} className="sidebar-group">
              <button
                type="button"
                className={`nav-link sidebar-group-toggle w-100 text-start ${active ? 'active-group' : ''}`}
                onClick={() =>
                  setOpenGroups((prev) => ({
                    ...prev,
                    [item.label]: !(prev[item.label] ?? active),
                  }))
                }
              >
                <i className={`bi ${item.icon}`} />
                <span className="flex-grow-1">{item.label}</span>
                <i className={`bi bi-chevron-${open ? 'down' : 'right'} small`} />
              </button>
              {open ? (
                <div className="sidebar-submenu">
                  {item.children.map((child) => {
                    const childActive = isActivePath(pathname, child.href);
                    return (
                      <Link
                        key={child.href}
                        href={child.href}
                        className={`nav-link sub-link ${childActive ? 'active' : ''}`}
                      >
                        <i className={`bi ${item.icon}`} />
                        {child.label}
                      </Link>
                    );
                  })}
                </div>
              ) : null}
            </div>
          );
        }

        const href = item.href!;
        const active = isActivePath(pathname, href);
        return (
          <Link
            key={href}
            href={href}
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
      {NAV.filter((item) => !item.superOnly || isSuperAdmin).map((item) => {
        if (item.children?.length) {
          return (
            <div key={item.label} className="sidebar-group">
              <div className="nav-link sidebar-group-toggle">
                <i className={`bi ${item.icon}`} />
                {item.label}
              </div>
              <div className="sidebar-submenu">
                {item.children.map((child) => (
                  <Link key={child.href} href={child.href} className="nav-link sub-link">
                    <i className={`bi ${item.icon}`} />
                    {child.label}
                  </Link>
                ))}
              </div>
            </div>
          );
        }
        return (
          <Link key={item.href} href={item.href!} className="nav-link">
            <i className={`bi ${item.icon}`} />
            {item.label}
          </Link>
        );
      })}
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
