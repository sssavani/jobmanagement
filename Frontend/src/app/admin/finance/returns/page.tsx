'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Button, Form, Modal, Pagination } from 'react-bootstrap';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { DataTable } from '@/components/ui/DataTable';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import {
  deleteReturn,
  fetchBalances,
  fetchReturns,
  updateReturnStatus,
} from '@/lib/api/finance';
import { formatMoney } from '@/lib/format';
import { getApiErrorMessage } from '@/lib/errors';
import { CashReturnStatus, type CashReturn } from '@/types';

export default function AdminCashReturnsPage() {
  const [rows, setRows] = useState<CashReturn[]>([]);
  const [onHandByEmployee, setOnHandByEmployee] = useState<Record<number, number>>(
    {},
  );
  const [loading, setLoading] = useState(true);
  const [statusInput, setStatusInput] = useState<CashReturnStatus | ''>(
    CashReturnStatus.PENDING,
  );
  const [status, setStatus] = useState<CashReturnStatus | ''>(
    CashReturnStatus.PENDING,
  );
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selected, setSelected] = useState<CashReturn | null>(null);
  const [decision, setDecision] = useState<'CONFIRMED' | 'REJECTED'>('CONFIRMED');
  const [remarks, setRemarks] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [res, balances] = await Promise.all([
        fetchReturns({
          page,
          limit: 10,
          status: status || undefined,
        }),
        fetchBalances(),
      ]);
      setRows(res.data);
      setTotalPages(res.meta.totalPages);
      setOnHandByEmployee(
        Object.fromEntries(
          balances.map((b) => [b.employeeId, b.availableBalance]),
        ),
      );
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [page, status]);

  useEffect(() => {
    load();
  }, [load]);

  const submitReview = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      await updateReturnStatus(selected.id, decision, remarks || undefined);
      toast.success(
        decision === 'CONFIRMED' ? 'Cash return confirmed' : 'Cash return rejected',
      );
      setSelected(null);
      load();
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: number) => {
    if (!confirm('Delete this cash return?')) return;
    try {
      await deleteReturn(id);
      toast.success('Cash return deleted');
      load();
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    }
  };

  return (
    <>
      <PageHeader
        title="Cash Return"
        subtitle="Track unused cash returned by employees"
        actions={
          <Link href="/admin/finance/returns/new" className="btn btn-primary">
            <i className="bi bi-plus-lg me-1" />
            Add Return
          </Link>
        }
      />
      <Form autoComplete="off"
        className="row g-2 mb-3 align-items-end"
        onSubmit={(e) => {
          e.preventDefault();
          setStatus(statusInput);
          setPage(1);
        }}
      >
        <div className="col-md-3">
          <Form.Label>Status</Form.Label>
          <Form.Select
            value={statusInput}
            onChange={(e) =>
              setStatusInput(e.target.value as CashReturnStatus | '')
            }
          >
            <option value="">All statuses</option>
            {Object.values(CashReturnStatus).map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Form.Select>
        </div>
        <div className="col-md-2">
          <Button type="submit" className="w-100">
            <i className="bi bi-search me-1" />
            Search
          </Button>
        </div>
      </Form>
      {loading ? (
        <LoadingSpinner />
      ) : (
        <DataTable
          rows={rows}
          rowKey={(r) => r.id}
          columns={[
            {
              key: 'date',
              header: 'Date',
              render: (r) => r.returnDate?.slice(0, 10) ?? '—',
            },
            {
              key: 'employee',
              header: 'Employee',
              render: (r) =>
                r.employee
                  ? `${r.employee.name} (${r.employee.employeeCode})`
                  : `#${r.employeeId}`,
            },
            {
              key: 'amount',
              header: 'Return amount',
              render: (r) => formatMoney(r.amount),
            },
            {
              key: 'onHand',
              header: 'On hand',
              render: (r) => formatMoney(onHandByEmployee[r.employeeId]),
            },
            {
              key: 'notes',
              header: 'Notes',
              render: (r) => r.notes || '—',
            },
            {
              key: 'status',
              header: 'Status',
              render: (r) => <StatusBadge status={r.status} />,
            },
            {
              key: 'actions',
              header: '',
              render: (r) => (
                <div className="d-flex gap-2">
                  {r.status === CashReturnStatus.PENDING ? (
                    <>
                      <Button
                        size="sm"
                        variant="success"
                        onClick={() => {
                          setSelected(r);
                          setDecision('CONFIRMED');
                          setRemarks('');
                        }}
                      >
                        Confirm
                      </Button>
                      <Button
                        size="sm"
                        variant="outline-warning"
                        onClick={() => {
                          setSelected(r);
                          setDecision('REJECTED');
                          setRemarks('');
                        }}
                      >
                        Reject
                      </Button>
                    </>
                  ) : null}
                  <Button
                    size="sm"
                    variant="outline-danger"
                    onClick={() => remove(r.id)}
                  >
                    Delete
                  </Button>
                </div>
              ),
            },
          ]}
        />
      )}
      {totalPages > 1 ? (
        <Pagination className="mt-3 justify-content-center">
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
            <Pagination.Item key={p} active={p === page} onClick={() => setPage(p)}>
              {p}
            </Pagination.Item>
          ))}
        </Pagination>
      ) : null}

      <Modal show={!!selected} onHide={() => setSelected(null)} centered>
        <Modal.Header closeButton>
          <Modal.Title>
            {decision === 'CONFIRMED' ? 'Confirm return' : 'Reject return'}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <p>
            {formatMoney(selected?.amount)} from{' '}
            {selected?.employee?.name ?? `Employee #${selected?.employeeId}`}
          </p>
          <Form.Group>
            <Form.Label>Remarks</Form.Label>
            <Form.Control
              as="textarea"
              rows={2}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
            />
          </Form.Group>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="outline-secondary" onClick={() => setSelected(null)}>
            Cancel
          </Button>
          <Button
            variant={decision === 'CONFIRMED' ? 'success' : 'danger'}
            onClick={submitReview}
            disabled={saving}
          >
            {saving ? 'Saving…' : decision === 'CONFIRMED' ? 'Confirm' : 'Reject'}
          </Button>
        </Modal.Footer>
      </Modal>
    </>
  );
}
