'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Button, Form } from 'react-bootstrap';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { DataTable } from '@/components/ui/DataTable';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { deleteWorkType, fetchWorkTypes } from '@/lib/api/workTypes';
import type { JobWorkType } from '@/types';
import { getApiErrorMessage } from '@/lib/errors';

export default function WorkTypesPage() {
  const [rows, setRows] = useState<JobWorkType[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState<JobWorkType | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setRows(await fetchWorkTypes());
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
      await deleteWorkType(deleting.id);
      toast.success('Job work type deleted');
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
        title="Job Work Type"
        subtitle="Manufacturing process steps used on jobs"
        actions={
          <Link href="/admin/work-types/new" className="btn btn-primary">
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
            placeholder="Work Type Name…"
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
        {filtered.length} work type{filtered.length === 1 ? '' : 's'}
        {rows.length !== filtered.length ? ` of ${rows.length}` : ''}
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : (
        <DataTable
          rows={filtered}
          rowKey={(r) => r.id}
          emptyTitle="No job work types found"
          columns={[
            {
              key: 'sr',
              header: 'Sr. No',
              render: (_r, index) => index + 1,
            },
            {
              key: 'name',
              header: 'Work Type Name',
              render: (r) => r.name,
            },
            {
              key: 'attachment',
              header: 'Attachment',
              render: (r) => (r.attachmentEnabled ? 'Yes' : 'No'),
            },
            {
              key: 'actions',
              header: 'Actions',
              render: (r) => (
                <div className="d-flex gap-2">
                  <Link
                    href={`/admin/work-types/${r.id}/edit`}
                    className="btn btn-sm btn-outline-primary"
                  >
                    Edit
                  </Link>
                  <Button
                    size="sm"
                    variant="outline-danger"
                    title={
                      (r.usageCount ?? 0) > 0
                        ? 'Cannot delete while used on jobs'
                        : 'Delete'
                    }
                    disabled={(r.usageCount ?? 0) > 0 || r.canDelete === false}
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
        title="Delete job work type"
        message={
          deleting
            ? `Delete "${deleting.name}"? This cannot be undone.`
            : ''
        }
        confirmLabel="Delete"
        loading={deletingBusy}
        onConfirm={confirmDelete}
        onHide={() => setDeleting(null)}
      />
    </>
  );
}
