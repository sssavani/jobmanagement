'use client';

import { useEffect, useState } from 'react';
import { Row, Col } from 'react-bootstrap';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatCard } from '@/components/ui/StatCard';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { fetchEmployeeDashboard } from '@/lib/api/dashboard';
import type { EmployeeDashboardStats, JobWorkTaskStatus } from '@/types';
import { getApiErrorMessage } from '@/lib/errors';
import { toast } from 'react-toastify';

const STATUS_ORDER: JobWorkTaskStatus[] = [
  'PENDING',
  'IN_PROGRESS',
  'ON_HOLD',
  'COMPLETED',
];

export default function EmployeeDashboardPage() {
  const [data, setData] = useState<EmployeeDashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        setData(await fetchEmployeeDashboard());
      } catch (e) {
        toast.error(getApiErrorMessage(e));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return <LoadingSpinner />;
  if (!data) return null;

  const countFor = (status: JobWorkTaskStatus) =>
    data.workByStatus.find((s) => s.status === status)?.count ?? 0;
  const total = data.workByStatus.reduce((a, b) => a + b.count, 0);

  return (
    <>
      <PageHeader title="My dashboard" subtitle="Assigned work summary" />
      <Row className="g-3">
        <Col md={6} xl={3}>
          <StatCard title="Total assigned" value={total} icon="bi-collection" />
        </Col>
        {STATUS_ORDER.map((status) => (
          <Col md={6} xl={3} key={status}>
            <StatCard
              title={status.replace(/_/g, ' ')}
              value={countFor(status)}
              icon={
                status === 'COMPLETED'
                  ? 'bi-check-circle'
                  : status === 'IN_PROGRESS'
                    ? 'bi-play'
                    : 'bi-pause-circle'
              }
            />
          </Col>
        ))}
      </Row>
    </>
  );
}