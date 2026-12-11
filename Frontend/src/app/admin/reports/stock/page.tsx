'use client';

import { useCallback, useEffect, useState } from 'react';
import { Button, Col, Form, Row } from 'react-bootstrap';
import { toast } from 'react-toastify';
import { format } from 'date-fns';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatCard } from '@/components/ui/StatCard';
import { DataTable } from '@/components/ui/DataTable';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { fetchStockReport } from '@/lib/api/reports';
import { fetchStockItems } from '@/lib/api/stock';
import type { StockItem, StockReportResponse } from '@/types';
import { getApiErrorMessage } from '@/lib/errors';

export default function StockReportPage() {
  const [data, setData] = useState<StockReportResponse | null>(null);
  const [items, setItems] = useState<StockItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [stockItemIdInput, setStockItemIdInput] = useState(0);
  const [stockItemId, setStockItemId] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setData(
        await fetchStockReport({
          stockItemId: stockItemId || undefined,
        }),
      );
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [stockItemId]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    (async () => {
      try {
        setItems(await fetchStockItems());
      } catch {
        setItems([]);
      }
    })();
  }, []);

  return (
    <>
      <PageHeader
        title="Stock report"
        subtitle="On-hand balance with entry, use, and wastage totals"
      />

      <Form autoComplete="off"
        className="row g-3 mb-3 align-items-end"
        onSubmit={(e) => {
          e.preventDefault();
          setStockItemId(stockItemIdInput);
        }}
      >
        <Col md={4}>
          <Form.Label>Stock item</Form.Label>
          <Form.Select
            value={stockItemIdInput}
            onChange={(e) => setStockItemIdInput(Number(e.target.value))}
          >
            <option value={0}>All items</option>
            {items.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name} ({item.code})
              </option>
            ))}
          </Form.Select>
        </Col>
        <Col md={2}>
          <Button type="submit" className="w-100">
            <i className="bi bi-search me-1" />
            Search
          </Button>
        </Col>
      </Form>

      {loading || !data ? (
        <LoadingSpinner />
      ) : (
        <>
          <Row className="g-3 mb-4">
            <Col md={4} lg>
              <StatCard title="Items" value={data.summary.itemCount} icon="bi-box-seam" />
            </Col>
            <Col md={4} lg>
              <StatCard title="Total in" value={data.summary.totalIn} icon="bi-box-arrow-in-down" />
            </Col>
            <Col md={4} lg>
              <StatCard title="Used" value={data.summary.totalUsed} icon="bi-hammer" />
            </Col>
            <Col md={4} lg>
              <StatCard title="Wastage" value={data.summary.totalWastage} icon="bi-trash" />
            </Col>
            <Col md={4} lg>
              <StatCard title="On hand" value={data.summary.totalOnHand} icon="bi-boxes" />
            </Col>
          </Row>

          <h2 className="h6 mb-2">Stock balances</h2>
          <DataTable
            rows={data.rows}
            rowKey={(r) => r.id}
            emptyTitle="No stock items found"
            columns={[
              { key: 'code', header: 'Code', render: (r) => r.code },
              { key: 'name', header: 'Name', render: (r) => r.name },
              { key: 'unit', header: 'Unit', render: (r) => r.unit },
              { key: 'in', header: 'In', render: (r) => r.totalIn },
              { key: 'used', header: 'Used', render: (r) => r.totalUsed },
              {
                key: 'wastage',
                header: 'Wastage',
                render: (r) => r.totalWastage,
              },
              { key: 'onHand', header: 'On hand', render: (r) => r.onHand },
              {
                key: 'active',
                header: 'Active',
                render: (r) => (r.isActive ? 'Yes' : 'No'),
              },
            ]}
          />

          {stockItemId && data.movements.length ? (
            <div className="mt-4">
              <h2 className="h6 mb-2">Recent movements</h2>
              <DataTable
                rows={data.movements}
                rowKey={(r) => r.id}
                columns={[
                  {
                    key: 'date',
                    header: 'Date',
                    render: (r) =>
                      r.movedAt
                        ? format(new Date(r.movedAt), 'dd MMM yyyy')
                        : '—',
                  },
                  {
                    key: 'type',
                    header: 'Type',
                    render: (r) => r.type.replace(/_/g, ' '),
                  },
                  {
                    key: 'qty',
                    header: 'Quantity',
                    render: (r) => r.quantity,
                  },
                  {
                    key: 'job',
                    header: 'Job',
                    render: (r) => r.jobNumber ?? '—',
                  },
                  {
                    key: 'remarks',
                    header: 'Remarks',
                    render: (r) => r.remarks || '—',
                  },
                ]}
              />
            </div>
          ) : null}
        </>
      )}
    </>
  );
}
