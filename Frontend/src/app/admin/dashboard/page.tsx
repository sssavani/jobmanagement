'use client';

import { useEffect, useState } from 'react';
import { Row, Col, Card, Table } from 'react-bootstrap';
import Link from 'next/link';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatCard } from '@/components/ui/StatCard';
import { JobProgressBar } from '@/components/ui/ProgressBar';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { fetchAdminDashboard } from '@/lib/api/dashboard';
import type { AdminDashboardStats } from '@/types';
import { getApiErrorMessage } from '@/lib/errors';
import { toast } from 'react-toastify';

export default function AdminDashboardPage() {
  const [data, setData] = useState<AdminDashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        setData(await fetchAdminDashboard());
      } catch (e) {
        toast.error(getApiErrorMessage(e));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return <LoadingSpinner />;
  if (!data) return null;

  const inProgress =
    data.jobsByStatus.find((s) => s.status === 'IN_PROGRESS')?.count ?? 0;
  const pending =
    data.jobsByStatus.find((s) => s.status === 'PENDING')?.count ?? 0;

  return (
    <>
      <PageHeader
        title="Admin Dashboard"
        subtitle="Overview of jobs, workforce, and delivery risk"
      />
      <Row className="g-3 mb-4">
        <Col md={6} xl={4} xxl={2}>
          <StatCard title="Total Jobs" value={data.totalJobs} icon="bi-briefcase" />
        </Col>
        <Col md={6} xl={4} xxl={2}>
          <StatCard
            title="Total Customers"
            value={data.totalCustomers ?? 0}
            icon="bi-building"
          />
        </Col>
        <Col md={6} xl={4} xxl={2}>
          <StatCard
            title="Total Employees"
            value={data.totalEmployees}
            icon="bi-people"
          />
        </Col>
        <Col md={6} xl={4} xxl={2}>
          <StatCard title="In Progress" value={inProgress} icon="bi-play-circle" />
        </Col>
        <Col md={6} xl={4} xxl={2}>
          <StatCard title="Pending" value={pending} icon="bi-hourglass" />
        </Col>
        <Col md={6} xl={4} xxl={2}>
          <StatCard
            title="Overdue"
            value={data.overdueJobs}
            icon="bi-exclamation-triangle"
            accent="#dc2626"
          />
        </Col>
      </Row>

      <Row className="g-3">
        <Col lg={5}>
          <Card className="shadow-sm border-0 h-100">
            <Card.Header className="bg-white fw-semibold">At a glance</Card.Header>
            <Card.Body>
              <p className="mb-2">
                <strong>{data.totalCustomers ?? 0}</strong> customers ·{' '}
                <strong>{data.totalEmployees}</strong> employees
              </p>
              <Table size="sm" className="mb-0">
                <thead>
                  <tr>
                    <th>Job status</th>
                    <th className="text-end">Count</th>
                  </tr>
                </thead>
                <tbody>
                  {data.jobsByStatus.map((row) => (
                    <tr key={row.status}>
                      <td>{row.status.replace(/_/g, ' ')}</td>
                      <td className="text-end">{row.count}</td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </Card.Body>
          </Card>
        </Col>
        <Col lg={7}>
          <Card className="shadow-sm border-0 h-100">
            <Card.Header className="bg-white fw-semibold d-flex justify-content-between">
              <span>Job progress</span>
              <Link href="/admin/jobs" className="small">
                View all
              </Link>
            </Card.Header>
            <Card.Body className="p-0">
              <Table hover responsive className="mb-0 align-middle">
                <thead className="table-light">
                  <tr>
                    <th>Job #</th>
                    <th>Title</th>
                    <th style={{ minWidth: 140 }}>Progress</th>
                  </tr>
                </thead>
                <tbody>
                  {data.jobWiseProgress.map((j) => (
                    <tr key={j.jobId}>
                      <td>
                        <Link href={`/admin/jobs/${j.jobId}`}>{j.jobNumber}</Link>
                      </td>
                      <td>{j.title}</td>
                      <td>
                        <JobProgressBar value={j.progress} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </>
  );
}