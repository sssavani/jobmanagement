'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Button, Form } from 'react-bootstrap';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { DataTable } from '@/components/ui/DataTable';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { deleteJobType, fetchJobTypes } from '@/lib/api/jobTypes';
import type { JobType } from '@/types';
import { getApiErrorMessage } from '@/lib/errors';

export default function JobTypesPage() {
  const [rows, setRows] = useState<JobType[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState<JobType | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setRows(await fetchJobTypes());
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) => r.name.toLowerCase().includes(q));
  }, [rows, search]);

  const confirmDelete = async () => {
    if (!deleting) return;
    setDeletingBusy(true);
    try {
      await deleteJobType(deleting.id);
      toast.success('Job type deleted');
      setDeleting(null);
      await load();
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    } finally {
      setDeletingBusy(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Job Type"
        subtitle="Job type master"
        actions={
          <Link href="/admin/job-types/new" className="btn btn-primary">
            <i className="bi bi-plus-lg me-1" />
            Add
          </Link>
        }
      />

      <Form autoComplete="off"
        className="row g-2 mb-3 align-items-end"
        onSubmit={(e) => {
          e.preventDefault();
          setSearch(searchInput.trim());
        }}
      >
        <div className="col-md-4">
          <Form.Label>Search</Form.Label>
          <Form.Control
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Name…"
          />
        </div>
        <div className="col-md-2">
          <Button type="submit" className="w-100">
            <i className="bi bi-search me-1" />
            Search
          </Button>
        </div>
      </Form>

      <div className="text-muted small mb-3">
        {filtered.length} job type{filtered.length === 1 ? '' : 's'}
        {rows.length !== filtered.length ? ` of ${rows.length}` : ''}
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : (
        <DataTable
          rows={filtered}
          rowKey={(r) => r.id}
          emptyTitle="No job types found"
          columns={[
            {
              key: 'sr',
              header: 'Sr. No',
              render: (_r, index) => index + 1,
            },
            {
              key: 'name',
              header: 'Name',
              render: (r) => r.name,
            },
            {
              key: 'options',
              header: 'Options',
              render: (r) =>
                r.options?.length ? (
                  <div className="d-flex flex-column gap-1">
                    {[...r.options]
                      .sort((a, b) => a.sequence - b.sequence || a.id - b.id)
                      .map((o) => (
                        <div key={o.id}>{o.label}</div>
                      ))}
                  </div>
                ) : (
                  '—'
                ),
            },
            {
              key: 'actions',
              header: 'Actions',
              render: (r) => (
                <div className="d-flex gap-2">
                  <Link
                    href={`/admin/job-types/${r.id}/edit`}
                    className="btn btn-sm btn-outline-primary"
                  >
                    Edit
                  </Link>
                  <Button
                    size="sm"
                    variant="outline-danger"
                    onClick={() => setDeleting(r)}
                  >
                    Delete
                  </Button>
                </div>
              ),
            },
          ]}
        />
      )}

      <ConfirmModal
        show={!!deleting}
        title="Delete job type"
        message={
          deleting ? `Delete "${deleting.name}"? This cannot be undone.` : ''
        }
        confirmLabel="Delete"
        loading={deletingBusy}
        onConfirm={confirmDelete}
        onHide={() => setDeleting(null)}
      />
    </>
  );
}
