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

type ActiveFilter = 'all' | 'active' | 'inactive';

export default function WorkTypesPage() {
  const [rows, setRows] = useState<JobWorkType[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState<JobWorkType | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [activeInput, setActiveInput] = useState<ActiveFilter>('all');
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState<ActiveFilter>('all');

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
    return rows.filter((r) => {
      if (activeFilter === 'active' && !r.isActive) return false;
      if (activeFilter === 'inactive' && r.isActive) return false;
      if (!q) return true;
      return (
        r.name.toLowerCase().includes(q) ||
        r.code.toLowerCase().includes(q) ||
        (r.description ?? '').toLowerCase().includes(q)
      );
    });
  }, [rows, search, activeFilter]);

  const confirmDelete = async () => {
    if (!deleting) return;
    if (deleting.canDelete === false || (deleting.usageCount ?? 0) > 0) {
      toast.error(
        `Cannot delete "${deleting.name}" because it is assigned to job work.`,
      );
      setDeleting(null);
      return;
    }
    setDeletingBusy(true);
    try {
      await deleteWorkType(deleting.id);
      toast.success('Work type deleted');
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
        title="Work types"
        subtitle="Manufacturing process master"
        actions={
          <Link href="/admin/work-types/new" className="btn btn-primary">
            <i className="bi bi-plus-lg me-1" />
            Add work type
          </Link>
        }
      />

      <Form
        className="row g-2 mb-3 align-items-end"
        onSubmit={(e) => {
          e.preventDefault();
          setSearch(searchInput.trim());
          setActiveFilter(activeInput);
        }}
      >
        <div className="col-md-4">
          <Form.Label>Search</Form.Label>
          <Form.Control
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Name, code, or description…"
          />
        </div>
        <div className="col-md-3">
          <Form.Label>Status</Form.Label>
          <Form.Select
            value={activeInput}
            onChange={(e) => setActiveInput(e.target.value as ActiveFilter)}
          >
            <option value="all">All work types</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </Form.Select>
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
          emptyTitle="No work types found"
          columns={[
            { key: 'seq', header: '#', render: (r) => r.sequence },
            { key: 'code', header: 'Code', render: (r) => r.code },
            { key: 'name', header: 'Name', render: (r) => r.name },
            {
              key: 'usage',
              header: 'Used in jobs',
              render: (r) => r.usageCount ?? 0,
            },
            {
              key: 'active',
              header: 'Active',
              render: (r) => (
                <span
                  className={`badge ${r.isActive ? 'text-bg-success' : 'text-bg-secondary'}`}
                >
                  {r.isActive ? 'Yes' : 'No'}
                </span>
              ),
            },
            {
              key: 'actions',
              header: 'Actions',
              render: (r) => {
                const locked = r.canDelete === false || (r.usageCount ?? 0) > 0;
                return (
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
                      disabled={locked}
                      title={
                        locked
                          ? 'Assigned work types cannot be deleted'
                          : 'Delete work type'
                      }
                      onClick={() => setDeleting(r)}
                    >
                      Delete
                    </Button>
                  </div>
                );
              },
            },
          ]}
        />
      )}

      <ConfirmModal
        show={!!deleting}
        title="Delete work type"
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
