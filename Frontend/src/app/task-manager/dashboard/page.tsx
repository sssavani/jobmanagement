'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Row, Col } from 'react-bootstrap';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatCard } from '@/components/ui/StatCard';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { fetchTaskManagerDashboard } from '@/lib/api/dashboard';
import { getApiErrorMessage } from '@/lib/errors';
import { JobWorkTaskStatus, type TaskManagerDashboardStats } from '@/types';

const STATUS_ORDER: JobWorkTaskStatus[] = [
  JobWorkTaskStatus.PENDING,
  JobWorkTaskStatus.IN_PROGRESS,
  JobWorkTaskStatus.ON_HOLD,
  JobWorkTaskStatus.COMPLETED,
];

export default function TaskManagerDashboardPage() {
  const [data, setData] = useState<TaskManagerDashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        setData(await fetchTaskManagerDashboard());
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
      <PageHeader
        title="My dashboard"
        subtitle="Assigned work overview"
        actions={
          <Link href="/task-manager/my-work" className="btn btn-outline-secondary btn-sm">
            Open my work
          </Link>
        }
      />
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
                status === JobWorkTaskStatus.COMPLETED
                  ? 'bi-check-circle'
                  : status === JobWorkTaskStatus.IN_PROGRESS
                    ? 'bi-play'
                    : status === JobWorkTaskStatus.ON_HOLD
                      ? 'bi-pause-circle'
                      : 'bi-hourglass'
              }
            />
          </Col>
        ))}
      </Row>
    </>
  );
}