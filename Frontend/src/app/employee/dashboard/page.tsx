'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Row, Col, Card } from 'react-bootstrap';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatCard } from '@/components/ui/StatCard';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { fetchEmployeeDashboard } from '@/lib/api/dashboard';
import { fetchMyBalance, fetchMyReturns } from '@/lib/api/finance';
import { fetchMyExpenses } from '@/lib/api/expenses';
import { formatMoney } from '@/lib/format';
import { getApiErrorMessage } from '@/lib/errors';
import type { EmployeeDashboardStats, JobWorkTaskStatus } from '@/types';
import { CashReturnStatus } from '@/types';

const STATUS_ORDER: JobWorkTaskStatus[] = [
  'PENDING',
  'IN_PROGRESS',
  'ON_HOLD',
  'COMPLETED',
];

export default function EmployeeDashboardPage() {
  const [data, setData] = useState<EmployeeDashboardStats | null>(null);
  const [onHand, setOnHand] = useState<number | null>(null);
  const [expenseCount, setExpenseCount] = useState(0);
  const [pendingReturns, setPendingReturns] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [dash, balance, expenses, returns] = await Promise.all([
          fetchEmployeeDashboard(),
          fetchMyBalance(),
          fetchMyExpenses({ page: 1, limit: 1 }),
          fetchMyReturns({ page: 1, limit: 1, status: CashReturnStatus.PENDING }),
        ]);
        setData(dash);
        setOnHand(balance.availableBalance);
        setExpenseCount(expenses.meta.total);
        setPendingReturns(returns.meta.total);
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
        subtitle="Work and finance overview"
      />

      <h2 className="h5 mb-3">Finance</h2>
      <Row className="g-3 mb-3">
        <Col md={4}>
          <StatCard
            title="On hand"
            value={formatMoney(onHand)}
            icon="bi-wallet2"
          />
        </Col>
        <Col md={4}>
          <StatCard
            title="My expenses"
            value={expenseCount}
            icon="bi-receipt"
          />
        </Col>
        <Col md={4}>
          <StatCard
            title="Pending returns"
            value={pendingReturns}
            icon="bi-cash-coin"
          />
        </Col>
      </Row>
      <Row className="g-3 mb-4">
        <Col md={6}>
          <Card className="border-0 shadow-sm h-100">
            <Card.Body className="d-flex flex-column">
              <h3 className="h6">Manage expenses</h3>
              <p className="text-muted small mb-3">
                Add expenses against your cash, upload receipts, and update status.
              </p>
              <div className="d-flex flex-wrap gap-2 mt-auto">
                <Link href="/employee/expenses" className="btn btn-outline-primary btn-sm">
                  View expenses
                </Link>
                <Link href="/employee/expenses/new" className="btn btn-primary btn-sm">
                  Add expense
                </Link>
              </div>
            </Card.Body>
          </Card>
        </Col>
        <Col md={6}>
          <Card className="border-0 shadow-sm h-100">
            <Card.Body className="d-flex flex-column">
              <h3 className="h6">Cash return</h3>
              <p className="text-muted small mb-3">
                Return unused cash and track confirmation status.
              </p>
              <div className="d-flex flex-wrap gap-2 mt-auto">
                <Link
                  href="/employee/finance/returns"
                  className="btn btn-outline-primary btn-sm"
                >
                  View returns
                </Link>
                <Link
                  href="/employee/finance/returns/new"
                  className="btn btn-primary btn-sm"
                >
                  Return cash
                </Link>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      <div className="d-flex justify-content-between align-items-center mb-3">
        <h2 className="h5 mb-0">My work</h2>
        <Link href="/employee/my-work" className="btn btn-outline-secondary btn-sm">
          Open my work
        </Link>
      </div>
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
