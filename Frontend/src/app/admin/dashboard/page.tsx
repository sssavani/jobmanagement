'use client';

import { useEffect, useState } from 'react';
import { Row, Col, Card, Table } from 'react-bootstrap';
import Link from 'next/link';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatCard } from '@/components/ui/StatCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { JobProgressBar } from '@/components/ui/ProgressBar';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { fetchAdminDashboard } from '@/lib/api/dashboard';
import type { AdminDashboardStats } from '@/types';
import { getApiErrorMessage } from '@/lib/errors';
import { formatCustomerLabel } from '@/lib/formatCustomer';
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

  return (
    <>
      <PageHeader
        title="Admin Dashboard"
        subtitle="Jobs and delivery overview"
        actions={
          <Link href="/admin/jobs" className="btn btn-outline-secondary btn-sm">
            View jobs
          </Link>
        }
      />

      <Row className="g-3 mb-4">
        <Col md={6} xl={3}>
          <StatCard title="Total Jobs" value={data.totalJobs} icon="bi-briefcase" />
        </Col>
        <Col md={6} xl={3}>
          <StatCard
            title="Customers"
            value={data.totalCustomers ?? 0}
            icon="bi-building"
          />
        </Col>
        <Col md={6} xl={3}>
          <StatCard
            title="Task Managers"
            value={data.totalTaskManagers ?? 0}
            icon="bi-person-gear"
          />
        </Col>
        <Col md={6} xl={3}>
          <StatCard
            title="Overdue Jobs"
            value={data.overdueJobs}
            icon="bi-exclamation-triangle"
            accent="#dc2626"
          />
        </Col>
      </Row>

      <Card className="shadow-sm border-0">
        <Card.Header className="bg-white fw-semibold d-flex justify-content-between align-items-center">
          <span>Recent jobs</span>
          <Link href="/admin/jobs" className="small">
            View all
          </Link>
        </Card.Header>
        <Card.Body className="p-0">
          {data.jobWiseProgress.length ? (
            <Table hover responsive className="mb-0 align-middle">
              <thead className="table-light">
                <tr>
                  <th>Customer Name</th>
                  <th>Job #</th>
                  <th>Job Title</th>
                  <th>Status</th>
                  <th style={{ minWidth: 140 }}>Progress</th>
                </tr>
              </thead>
              <tbody>
                {data.jobWiseProgress.map((j) => (
                  <tr key={j.jobId}>
                    <td>
                      {formatCustomerLabel({
                        customerName: j.customerName,
                        companyName: j.companyName,
                      })}
                    </td>
                    <td>
                      <Link href={`/admin/jobs/${j.jobId}`}>{j.jobNumber}</Link>
                    </td>
                    <td>{j.title}</td>
                    <td>{j.status ? <StatusBadge status={j.status} /> : '—'}</td>
                    <td>
                      <JobProgressBar value={j.progress} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          ) : (
            <div className="p-4 text-muted small">No jobs yet.</div>
          )}
        </Card.Body>
      </Card>
    </>
  );
}
