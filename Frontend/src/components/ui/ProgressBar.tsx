import { ProgressBar as BSProgress } from 'react-bootstrap';

export function JobProgressBar({ value }: { value: number }) {
  const v = Math.min(100, Math.max(0, Math.round(value)));
  let variant: string = 'info';
  if (v >= 100) variant = 'success';
  else if (v >= 60) variant = 'primary';

  return (
    <div className="d-flex align-items-center gap-2">
      <BSProgress now={v} variant={variant} style={{ height: 8, flex: 1, minWidth: 80 }} />
      <small className="text-muted">{v}%</small>
    </div>
  );
}