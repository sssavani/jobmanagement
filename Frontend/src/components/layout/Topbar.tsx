'use client';

import type { ReactNode } from 'react';
import { Button } from 'react-bootstrap';
import { useAuth } from '@/contexts/AuthContext';
import { ThemeSwitcher } from '@/components/ui/ThemeSwitcher';

export function Topbar({
  portalTitle,
  onMenuToggle,
}: {
  portalTitle: ReactNode;
  onMenuToggle?: () => void;
}) {
  const { user, logout } = useAuth();

  return (
    <header className="topbar">
      <div className="d-flex align-items-center gap-2">
        {onMenuToggle ? (
          <Button
            variant="outline-secondary"
            size="sm"
            className="d-lg-none"
            onClick={onMenuToggle}
            aria-label="Toggle menu"
          >
            <i className="bi bi-list" />
          </Button>
        ) : null}
        <span className="fw-semibold text-secondary">{portalTitle}</span>
      </div>
      <div className="d-flex align-items-center gap-2 gap-sm-3">
        <ThemeSwitcher />
        <div className="text-end d-none d-sm-block">
          <div className="small fw-semibold">{user?.name}</div>
          <div className="text-muted" style={{ fontSize: '0.75rem' }}>
            {user?.role?.replace(/_/g, ' ')}
          </div>
        </div>
        <Button variant="outline-danger" size="sm" onClick={() => logout()}>
          <i className="bi bi-box-arrow-right me-1" />
          Logout
        </Button>
      </div>
    </header>
  );
}