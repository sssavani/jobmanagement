'use client';

import { useEffect, useState } from 'react';
import { Card, Col, Row } from 'react-bootstrap';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { DataTable } from '@/components/ui/DataTable';
import { fetchMyBalance, fetchMyCredits } from '@/lib/api/finance';
import { formatMoney } from '@/lib/format';
import { getApiErrorMessage } from '@/lib/errors';
import type { CashCredit, EmployeeBalance } from '@/types';

export default function EmployeeBalancePage() {
  const [balance, setBalance] = useState<EmployeeBalance | null>(null);
  const [credits, setCredits] = useState<CashCredit[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [b, c] = await Promise.all([
          fetchMyBalance(),
          fetchMyCredits({ page: 1, limit: 20 }),
        ]);
        setBalance(b);
        setCredits(c.data);
      } catch (e) {
        toast.error(getApiErrorMessage(e));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading || !balance) return <LoadingSpinner />;

  return (
    <>
      <PageHeader
        title="Available Balance"
        subtitle="Remaining cash after expenses and returns"
      />
      <Row className="g-3 mb-4">
        <Col md={3}>
          <Card className="border-0 shadow-sm h-100">
            <Card.Body>
              <div className="text-muted small">Cash credited</div>
              <div className="fs-4 fw-semibold">
                {formatMoney(balance.totalCredits)}
              </div>
            </Card.Body>
          </Card>
        </Col>
        <Col md={3}>
          <Card className="border-0 shadow-sm h-100">
            <Card.Body>
              <div className="text-muted small">Expenses</div>
              <div className="fs-4 fw-semibold">
                {formatMoney(balance.totalExpenses)}
              </div>
            </Card.Body>
          </Card>
        </Col>
        <Col md={3}>
          <Card className="border-0 shadow-sm h-100">
            <Card.Body>
              <div className="text-muted small">Cash returned</div>
              <div className="fs-4 fw-semibold">
                {formatMoney(balance.totalReturns + balance.pendingReturns)}
              </div>
            </Card.Body>
          </Card>
        </Col>
        <Col md={3}>
          <Card className="border-0 shadow-sm h-100">
            <Card.Body>
              <div className="text-muted small">Available balance</div>
              <div className="fs-4 fw-semibold text-success">
                {formatMoney(balance.availableBalance)}
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      <h2 className="h5 mb-3">Recent cash credits</h2>
      <DataTable
        rows={credits}
        rowKey={(r) => r.id}
        emptyTitle="No cash credits yet"
        columns={[
          {
            key: 'date',
            header: 'Date',
            render: (r) => r.creditDate?.slice(0, 10) ?? '—',
          },
          {
            key: 'amount',
            header: 'Amount',
            render: (r) => formatMoney(r.amount),
          },
          {
            key: 'notes',
            header: 'Notes',
            render: (r) => r.notes || '—',
          },
        ]}
      />
    </>
  );
}
