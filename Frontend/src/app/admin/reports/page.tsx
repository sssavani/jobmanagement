'use client';

import { useEffect, useState } from 'react';
import { Card, Row, Col, Table } from 'react-bootstrap';
import { PageHeader } from '@/components/ui/PageHeader';
import { JobProgressBar } from '@/components/ui/ProgressBar';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { fetchAdminDashboard } from '@/lib/api/dashboard';
import type { AdminDashboardStats } from '@/types';
import { getApiErrorMessage } from '@/lib/errors';
import { toast } from 'react-toastify';

export default function ReportsPage() {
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
      <PageHeader title="Reports" subtitle="Expanded operational metrics" />
      <Row className="g-3">
        <Col lg={6}>
          <Card className="border-0 shadow-sm">
            <Card.Header className="bg-white fw-semibold">Jobs by status</Card.Header>
            <Table className="mb-0">
              <tbody>
                {data.jobsByStatus.map((r) => (
                  <tr key={r.status}>
                    <td>{r.status.replace(/_/g, ' ')}</td>
                    <td className="text-end fw-semibold">{r.count}</td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </Card>
        </Col>
        <Col lg={6}>
          <Card className="border-0 shadow-sm">
            <Card.Header className="bg-white fw-semibold">Employee pending load</Card.Header>
            <Table className="mb-0">
              <tbody>
                {data.employeeWisePending.map((r) => (
                  <tr key={r.employeeId}>
                    <td>Employee #{r.employeeId}</td>
                    <td className="text-end">{r.pending} tasks</td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </Card>
        </Col>
        <Col xs={12}>
          <Card className="border-0 shadow-sm">
            <Card.Header className="bg-white fw-semibold">Job completion</Card.Header>
            <Table responsive className="mb-0">
              <thead>
                <tr>
                  <th>Job</th>
                  <th>Title</th>
                  <th>Progress</th>
                </tr>
              </thead>
              <tbody>
                {data.jobWiseProgress.map((j) => (
                  <tr key={j.jobId}>
                    <td>{j.jobNumber}</td>
                    <td>{j.title}</td>
                    <td style={{ minWidth: 200 }}>
                      <JobProgressBar value={j.progress} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </Card>
        </Col>
      </Row>
    </>
  );
}