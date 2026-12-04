import { Card } from 'react-bootstrap';

interface StatCardProps {
  title: string;
  value: string | number;
  icon?: string;
  accent?: string;
}

export function StatCard({ title, value, icon, accent }: StatCardProps) {
  return (
    <Card className="stat-card h-100">
      <Card.Body>
        <div className="d-flex justify-content-between align-items-start">
          <div>
            <div className="text-muted small text-uppercase">{title}</div>
            <h3 className="fs-3 fw-bold mb-0 mt-1">{value}</h3>
          </div>
          {icon ? (
            <i
              className={`bi ${icon} fs-4`}
              style={{ color: accent ?? 'var(--jms-accent)' }}
            />
          ) : null}
        </div>
      </Card.Body>
    </Card>
  );
}