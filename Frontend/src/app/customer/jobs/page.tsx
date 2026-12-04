'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Form, Pagination } from 'react-bootstrap';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { DataTable } from '@/components/ui/DataTable';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { JobProgressBar } from '@/components/ui/ProgressBar';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { SearchField } from '@/components/forms/SearchField';
import { fetchCustomerJobs } from '@/lib/api/customerPortal';
import type { Job, JobStatus } from '@/types';
import { getApiErrorMessage } from '@/lib/errors';

export default function CustomerJobsPage() {
  const router = useRouter();
  const [rows, setRows] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<JobStatus | ''>('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchCustomerJobs({
        page,
        limit: 10,
        search: search || undefined,
        status: status || undefined,
      });
      setRows(res.data);
      setTotalPages(res.meta.totalPages);
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [page, search, status]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <>
      <PageHeader
        title="My jobs"
        subtitle="Track job progress and work status"
      />
      <div className="d-flex flex-wrap gap-2 mb-3">
        <div style={{ maxWidth: 320, flex: 1 }}>
          <SearchField
            value={search}
            onChange={setSearch}
            onSubmit={() => {
              setPage(1);
              load();
            }}
          />
        </div>
        <Form.Select
          style={{ maxWidth: 200 }}
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as JobStatus | '');
            setPage(1);
          }}
        >
          <option value="">All statuses</option>
          {['PENDING', 'IN_PROGRESS', 'ON_HOLD', 'COMPLETED', 'CANCELLED'].map(
            (s) => (
              <option key={s} value={s}>
                {s.replace(/_/g, ' ')}
              </option>
            ),
          )}
        </Form.Select>
      </div>
      {loading ? (
        <LoadingSpinner />
      ) : (
        <DataTable
          rows={rows}
          rowKey={(r) => r.id}
          onRowClick={(r) => router.push(`/customer/jobs/${r.id}`)}
          columns={[
            {
              key: 'job',
              header: 'Job',
              render: (r) => (
                <div>
                  <div className="fw-semibold">{r.jobNumber}</div>
                  <div className="small text-muted">{r.title}</div>
                </div>
              ),
            },
            {
              key: 'status',
              header: 'Job status',
              render: (r) => <StatusBadge status={r.status} />,
            },
            {
              key: 'progress',
              header: 'Progress',
              render: (r) => (
                <div style={{ minWidth: 120 }}>
                  <JobProgressBar value={r.progress ?? 0} />
                </div>
              ),
            },
            {
              key: 'priority',
              header: 'Priority',
              render: (r) => <StatusBadge status={r.priority} />,
            },
            {
              key: 'due',
              header: 'Due',
              render: (r) => r.dueDate ?? '—',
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
    </>
  );
}
