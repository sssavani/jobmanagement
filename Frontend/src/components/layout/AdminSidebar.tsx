'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Nav } from 'react-bootstrap';
import { useAuth } from '@/contexts/AuthContext';
import { BrandMark } from '@/components/ui/BrandMark';

type NavChild = { href: string; label: string; permission?: string };
type NavItem = {
  href?: string;
  label: string;
  icon: string;
  permission?: string;
  children?: NavChild[];
};

const NAV: NavItem[] = [
  { href: '/admin/dashboard', label: 'Dashboard', icon: 'bi-speedometer2' },
  {
    href: '/admin/customers',
    label: 'Customer',
    icon: 'bi-building',
    permission: 'customer.view',
  },
  {
    href: '/admin/jobs',
    label: 'Job',
    icon: 'bi-briefcase',
    permission: 'job.view',
  },
  {
    href: '/admin/assignments',
    label: 'Assignment',
    icon: 'bi-person-check',
    permission: 'assignment.view',
  },
  {
    href: '/admin/task-managers',
    label: 'Task Manager',
    icon: 'bi-person-gear',
    permission: 'task_manager.view',
  },
  {
    href: '/admin/employees',
    label: 'Employee',
    icon: 'bi-people',
    permission: 'employee.view',
  },
  {
    label: 'Salary',
    icon: 'bi-cash-stack',
    children: [
      {
        href: '/admin/salary/attendance',
        label: 'Attendance',
        permission: 'salary.attendance.view',
      },
      {
        href: '/admin/salary/advances',
        label: 'Advance',
        permission: 'salary.advance.view',
      },
      {
        href: '/admin/salary/overtime',
        label: 'Overtime',
        permission: 'salary.overtime.view',
      },
      {
        href: '/admin/reports/salary',
        label: 'Monthly report',
        permission: 'salary.monthly_report.view',
      },
      {
        href: '/admin/salary/payments',
        label: 'Payments',
        permission: 'salary.payments.view',
      },
    ],
  },
  {
    label: 'Stock',
    icon: 'bi-box-seam',
    children: [
      {
        href: '/admin/stock/items',
        label: 'Stock Items',
        permission: 'stock.items.view',
      },
      {
        href: '/admin/stock/entries',
        label: 'Stock Entry',
        permission: 'stock.entries.view',
      },
      {
        href: '/admin/stock/wastage',
        label: 'Wastage',
        permission: 'stock.wastage.view',
      },
    ],
  },
  {
    href: '/admin/work-types',
    label: 'Work Types',
    icon: 'bi-list-check',
    permission: 'work_type.view',
  },
  {
    label: 'Reports',
    icon: 'bi-graph-up',
    children: [
      {
        href: '/admin/reports/jobs',
        label: 'Job',
        permission: 'reports.job.view',
      },
      {
        href: '/admin/reports/task-managers',
        label: 'Task Manager',
        permission: 'reports.task_manager.view',
      },
      {
        href: '/admin/reports/stock',
        label: 'Stock',
        permission: 'reports.stock.view',
      },
    ],
  },
  {
    href: '/admin/admin-users',
    label: 'Admin Users',
    icon: 'bi-shield-lock',
    permission: 'admin_users.view',
  },
  {
    label: 'Access Management',
    icon: 'bi-key',
    children: [
      {
        href: '/admin/access/departments',
        label: 'Departments',
        permission: 'access.departments.view',
      },
    ],
  },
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
        <BrandMark />
        <div className="small fw-normal opacity-75 mt-1">Admin Portal</div>
      </div>
      {children}
    </aside>
  );
}

function useVisibleNav(can: (...keys: string[]) => boolean) {
  return NAV.map((item) => {
    if (item.children?.length) {
      const children = item.children.filter(
        (c) => !c.permission || can(c.permission),
      );
      if (!children.length) return null;
      return { ...item, children };
    }
    if (item.permission && !can(item.permission)) return null;
    return item;
  }).filter(Boolean) as NavItem[];
}

function AdminSidebarNav() {
  const pathname = usePathname();
  const { can } = useAuth();
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});
  const items = useVisibleNav(can);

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
                <i
                  className={`bi bi-chevron-${open ? 'down' : 'right'} small`}
                />
              </button>
              {open ? (
                <div className="sidebar-submenu">
                  {item.children.map((child) => {
                    // Prefer the most specific sibling (e.g. /overtime/new over /overtime)
                    const childActive =
                      isActivePath(pathname, child.href) &&
                      !item.children!.some(
                        (other) =>
                          other.href.length > child.href.length &&
                          isActivePath(pathname, other.href),
                      );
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
  const { can } = useAuth();
  const items = useVisibleNav(can);

  return (
    <Nav className="flex-column sidebar-nav py-2">
      {items.map((item) => {
        if (item.children?.length) {
          return (
            <div key={item.label} className="sidebar-group">
              <div className="nav-link sidebar-group-toggle">
                <i className={`bi ${item.icon}`} />
                {item.label}
              </div>
              <div className="sidebar-submenu">
                {item.children.map((child) => (
                  <Link
                    key={child.href}
                    href={child.href}
                    className="nav-link sub-link"
                  >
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
