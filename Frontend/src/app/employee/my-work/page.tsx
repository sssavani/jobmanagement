'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Button, Form } from 'react-bootstrap';
import { PageHeader } from '@/components/ui/PageHeader';
import { DataTable } from '@/components/ui/DataTable';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { fetchMyWork } from '@/lib/api/employeeWork';
import type { JobWorkTask, JobWorkTaskStatus } from '@/types';
import { getApiErrorMessage } from '@/lib/errors';
import { formatCustomerLabel } from '@/lib/formatCustomer';
import { toast } from 'react-toastify';

export default function MyWorkPage() {
  const [rows, setRows] = useState<JobWorkTask[]>([]);
  const [statusInput, setStatusInput] = useState<JobWorkTaskStatus | ''>('');
  const [status, setStatus] = useState<JobWorkTaskStatus | ''>('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setRows(await fetchMyWork(status || undefined));
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <>
      <PageHeader title="My assigned work" subtitle="Open tasks on the shop floor" />
      <Form autoComplete="off"
        className="row g-2 mb-3 align-items-end"
        onSubmit={(e) => {
          e.preventDefault();
          setStatus(statusInput);
        }}
      >
        <div className="col-md-3">
          <Form.Label>Status</Form.Label>
          <Form.Select
            value={statusInput}
            onChange={(e) =>
              setStatusInput(e.target.value as JobWorkTaskStatus | '')
            }
          >
            <option value="">All statuses</option>
            {['PENDING', 'IN_PROGRESS', 'ON_HOLD', 'COMPLETED'].map((s) => (
              <option key={s} value={s}>
                {s.replace(/_/g, ' ')}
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
              key: 'job',
              header: 'Job',
              render: (r) => r.job?.jobNumber ?? r.jobId,
            },
            {
              key: 'type',
              header: 'Work type',
              render: (r) => r.jobWorkType?.name ?? '—',
            },
            {
              key: 'customer',
              header: 'Customer',
              render: (r) => formatCustomerLabel(r.job?.customer),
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
                <Link
                  href={`/employee/my-work/${r.id}`}
                  className="btn btn-sm btn-outline-secondary"
                >
                  View
                </Link>
              ),
            },
          ]}
        />
      )}
    </>
  );
}