'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button, Form, Pagination } from 'react-bootstrap';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { DataTable } from '@/components/ui/DataTable';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { JobProgressBar } from '@/components/ui/ProgressBar';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { fetchCustomerJobs } from '@/lib/api/customerPortal';
import type { Job, JobStatus } from '@/types';
import { getApiErrorMessage } from '@/lib/errors';

export default function CustomerJobsPage() {
  const router = useRouter();
  const [rows, setRows] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchInput, setSearchInput] = useState('');
  const [statusInput, setStatusInput] = useState<JobStatus | ''>('');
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
      <Form autoComplete="off"
        className="row g-2 mb-3 align-items-end"
        onSubmit={(e) => {
          e.preventDefault();
          setSearch(searchInput.trim());
          setStatus(statusInput);
          setPage(1);
        }}
      >
        <div className="col-md-5">
          <Form.Label>Search</Form.Label>
          <Form.Control
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search jobs…"
          />
        </div>
        <div className="col-md-4">
          <Form.Label>Status</Form.Label>
          <Form.Select
            value={statusInput}
            onChange={(e) => setStatusInput(e.target.value as JobStatus | '')}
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
        <div className="col-md-3">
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
