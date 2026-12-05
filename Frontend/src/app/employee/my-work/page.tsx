'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Form } from 'react-bootstrap';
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
  const [status, setStatus] = useState<JobWorkTaskStatus | ''>('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        setRows(await fetchMyWork(status || undefined));
      } catch (e) {
        toast.error(getApiErrorMessage(e));
      } finally {
        setLoading(false);
      }
    })();
  }, [status]);

  return (
    <>
      <PageHeader title="My assigned work" subtitle="Open tasks on the shop floor" />
      <div className="mb-3" style={{ maxWidth: 260 }}>
        <Form.Select
          value={status}
          onChange={(e) => setStatus(e.target.value as JobWorkTaskStatus | '')}
        >
          <option value="">All statuses</option>
          {['PENDING', 'IN_PROGRESS', 'ON_HOLD', 'COMPLETED'].map((s) => (
            <option key={s} value={s}>
              {s.replace(/_/g, ' ')}
            </option>
          ))}
        </Form.Select>
      </div>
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