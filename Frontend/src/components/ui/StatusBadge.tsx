import { Badge } from 'react-bootstrap';

const STATUS_COLORS: Record<string, string> = {
  ACTIVE: 'success',
  INACTIVE: 'secondary',
  PENDING: 'warning',
  DRAFT: 'secondary',
  IN_PROGRESS: 'info',
  ON_HOLD: 'dark',
  COMPLETED: 'success',
  CANCELLED: 'danger',
  SUBMITTED: 'primary',
  APPROVED: 'success',
  REJECTED: 'danger',
  SETTLED: 'success',
  CONFIRMED: 'success',
  VERIFIED: 'success',
  LOW: 'secondary',
  MEDIUM: 'primary',
  HIGH: 'warning',
  URGENT: 'danger',
  PRESENT: 'success',
  ABSENT: 'danger',
  HALF_DAY_ABSENT: 'warning',
};

export function StatusBadge({ status }: { status: string }) {
  const variant = STATUS_COLORS[status] ?? 'secondary';
  return (
    <Badge bg={variant} className="text-uppercase" style={{ fontSize: '0.7rem' }}>
      {status.replace(/_/g, ' ')}
    </Badge>
  );
}