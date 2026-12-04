'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Row, Col } from 'react-bootstrap';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatCard } from '@/components/ui/StatCard';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { fetchCustomerDashboard } from '@/lib/api/customerPortal';
import type { CustomerDashboardStats, JobStatus, JobWorkTaskStatus } from '@/types';
import { getApiErrorMessage } from '@/lib/errors';

const JOB_STATUS_ORDER: JobStatus[] = [
  'PENDING',
  'IN_PROGRESS',
  'ON_HOLD',
  'COMPLETED',
  'CANCELLED',
];

const WORK_STATUS_ORDER: JobWorkTaskStatus[] = [
  'PENDING',
  'IN_PROGRESS',
  'ON_HOLD',
  'COMPLETED',
];

export default function CustomerDashboardPage() {
  const [data, setData] = useState<CustomerDashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        setData(await fetchCustomerDashboard());
      } catch (e) {
        toast.error(getApiErrorMessage(e));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return <LoadingSpinner />;
  if (!data) return null;

  const jobCount = (status: JobStatus) =>
    data.jobsByStatus.find((s) => s.status === status)?.count ?? 0;
  const workCount = (status: JobWorkTaskStatus) =>
    data.workByStatus.find((s) => s.status === status)?.count ?? 0;

  return (
    <>
      <PageHeader
        title="Dashboard"
        subtitle="Overview of your jobs and work progress"
        actions={
          <Link href="/customer/jobs" className="btn btn-primary">
            View jobs
          </Link>
        }
      />
      <Row className="g-3 mb-4">
        <Col md={6} xl={3}>
          <StatCard title="Total jobs" value={data.totalJobs} icon="bi-briefcase" />
        </Col>
        {JOB_STATUS_ORDER.filter((s) => s !== 'DRAFT').map((status) => (
          <Col md={6} xl={3} key={status}>
            <StatCard
              title={status.replace(/_/g, ' ')}
              value={jobCount(status)}
              icon="bi-circle"
            />
          </Col>
        ))}
      </Row>
      <h2 className="h5 mb-3">Work task status</h2>
      <Row className="g-3">
        <Col md={6} xl={3}>
          <StatCard
            title="Total work tasks"
            value={data.totalWorkTasks}
            icon="bi-list-check"
          />
        </Col>
        {WORK_STATUS_ORDER.map((status) => (
          <Col md={6} xl={3} key={status}>
            <StatCard
              title={status.replace(/_/g, ' ')}
              value={workCount(status)}
              icon={
                status === 'COMPLETED'
                  ? 'bi-check-circle'
                  : status === 'IN_PROGRESS'
                    ? 'bi-play'
                    : 'bi-hourglass'
              }
            />
          </Col>
        ))}
      </Row>
    </>
  );
}
