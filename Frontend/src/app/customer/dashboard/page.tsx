'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Card, Col, Row } from 'react-bootstrap';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatCard } from '@/components/ui/StatCard';
import { DataTable } from '@/components/ui/DataTable';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { fetchCustomerDashboard } from '@/lib/api/customerPortal';
import type {
  CustomerDashboardStats,
  CustomerWorkTypeRemarkRow,
  JobStatus,
} from '@/types';
import { getApiErrorMessage } from '@/lib/errors';

const JOB_STATUS_ORDER: JobStatus[] = [
  'PENDING',
  'IN_PROGRESS',
  'ON_HOLD',
  'COMPLETED',
  'CANCELLED',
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
  const remarkRows = data.workTypeRemarks ?? [];

  return (
    <>
      <PageHeader
        title="Dashboard"
        subtitle="Overview of your jobs"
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

      <Card className="border-0 shadow-sm">
        <Card.Header className="bg-white fw-semibold">
          Work type remarks
        </Card.Header>
        <Card.Body className="p-0">
          <DataTable
            rows={remarkRows}
            rowKey={(r: CustomerWorkTypeRemarkRow) => r.taskId}
            emptyTitle="No work type remarks yet"
            columns={[
              {
                key: 'job',
                header: 'Job #',
                render: (r) => (
                  <Link href={`/customer/jobs/${r.jobId}`}>{r.jobNumber}</Link>
                ),
              },
              {
                key: 'title',
                header: 'Job Title',
                render: (r) => r.jobTitle || '—',
              },
              {
                key: 'workType',
                header: 'Work Type',
                render: (r) => r.workType || '—',
              },
              {
                key: 'remark',
                header: 'Remark',
                render: (r) => r.remark || '—',
              },
            ]}
          />
        </Card.Body>
      </Card>
    </>
  );
}
