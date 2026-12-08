'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

type NavChild = { href: string; label: string };
type NavItem = {
  href?: string;
  label: string;
  icon: string;
  children?: NavChild[];
};

const NAV: NavItem[] = [
  { href: '/employee/dashboard', label: 'Dashboard', icon: 'bi-speedometer2' },
  { href: '/employee/my-work', label: 'My Work', icon: 'bi-hammer' },
  {
    href: '/employee/salary',
    label: 'Salary',
    icon: 'bi-cash-stack',
  },
  {
    label: 'Finance',
    icon: 'bi-wallet2',
    children: [
      { href: '/employee/finance/balance', label: 'On Hand' },
      { href: '/employee/expenses', label: 'Expenses' },
      { href: '/employee/finance/returns', label: 'Cash Return' },
    ],
  },
  {
    label: 'Stock',
    icon: 'bi-box-seam',
    children: [
      { href: '/employee/stock/items', label: 'Stock Items' },
      { href: '/employee/stock/entries', label: 'Stock Entry' },
      { href: '/employee/stock/wastage', label: 'Wastage' },
    ],
  },
  { href: '/employee/completed', label: 'Completed', icon: 'bi-check2-circle' },
  { href: '/employee/profile', label: 'Profile', icon: 'bi-person' },
];

function isActivePath(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function groupActive(pathname: string, item: NavItem) {
  if (item.href) return isActivePath(pathname, item.href);
  return (item.children ?? []).some((c) => isActivePath(pathname, c.href));
}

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
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});

  return (
    <nav className="sidebar-nav py-2 d-flex flex-column">
      {NAV.map((item) => {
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
    </nav>
  );
}

function EmployeeSidebarFallback() {
  return (
    <nav className="sidebar-nav py-2 d-flex flex-column">
      {NAV.map((item) => {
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
