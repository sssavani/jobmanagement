'use client';

import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Button, Card, Form } from 'react-bootstrap';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { BackButton } from '@/components/ui/BackButton';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import {
  fetchAccessCatalog,
  fetchDepartment,
  fetchDepartmentPrivileges,
  setDepartmentPrivileges,
} from '@/lib/api/access';
import type { Department, PermissionModule } from '@/types';
import { getApiErrorMessage } from '@/lib/errors';
import { useAuth } from '@/contexts/AuthContext';

export default function DepartmentPrivilegesPage() {
  return (
    <Suspense fallback={<LoadingSpinner />}>
      <PrivilegesContent />
    </Suspense>
  );
}

function moduleKeys(mod: PermissionModule): string[] {
  const keys: string[] = [];
  if (mod.actions) {
    for (const a of mod.actions) keys.push(`${mod.key}.${a.key}`);
  }
  if (mod.submenus) {
    for (const sub of mod.submenus) {
      for (const a of sub.actions) {
        keys.push(`${mod.key}.${sub.key}.${a.key}`);
      }
    }
  }
  return keys;
}

function PrivilegesContent() {
  const { can } = useAuth();
  const router = useRouter();
  const params = useParams();
  const id = Number(params.id);
  const [dept, setDept] = useState<Department | null>(null);
  const [catalog, setCatalog] = useState<PermissionModule[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [d, cat, keys] = await Promise.all([
        fetchDepartment(id),
        fetchAccessCatalog(),
        fetchDepartmentPrivileges(id),
      ]);
      setDept(d);
      setCatalog(cat);
      setSelected(new Set(keys));
    } catch (e) {
      toast.error(getApiErrorMessage(e));
      router.push('/admin/access/departments');
    } finally {
      setLoading(false);
    }
  }, [id, router]);

  useEffect(() => {
    if (can('access.departments.manage_privileges')) load();
    else setLoading(false);
  }, [can, load]);

  const allKeys = useMemo(
    () => catalog.flatMap((m) => moduleKeys(m)),
    [catalog],
  );

  if (!can('access.departments.manage_privileges')) {
    return (
      <PageHeader
        title="Access denied"
        subtitle="You do not have permission to manage privileges"
      />
    );
  }

  if (loading || !dept) return <LoadingSpinner />;

  const toggle = (key: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const toggleModule = (mod: PermissionModule, on: boolean) => {
    const keys = moduleKeys(mod);
    setSelected((prev) => {
      const next = new Set(prev);
      for (const k of keys) {
        if (on) next.add(k);
        else next.delete(k);
      }
      return next;
    });
  };

  const selectAll = () => setSelected(new Set(allKeys));
  const clearAll = () => setSelected(new Set());

  const save = async () => {
    setSaving(true);
    try {
      await setDepartmentPrivileges(id, [...selected]);
      toast.success('Privileges saved');
      router.push('/admin/access/departments');
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader
        title={`Privileges — ${dept.name}`}
        subtitle="Tick modules, submenus, and actions for this department"
        actions={<BackButton href="/admin/access/departments" />}
      />

      <div className="d-flex flex-wrap gap-2 mb-3">
        <Button size="sm" variant="outline-primary" onClick={selectAll}>
          Select all
        </Button>
        <Button size="sm" variant="outline-secondary" onClick={clearAll}>
          Clear all
        </Button>
        <div className="text-muted small align-self-center ms-auto">
          {selected.size} selected
        </div>
      </div>

      <div className="d-flex flex-column gap-3 mb-4">
        {catalog.map((mod) => {
          const keys = moduleKeys(mod);
          const allOn = keys.every((k) => selected.has(k));
          const someOn = keys.some((k) => selected.has(k));
          return (
            <Card key={mod.key} className="border-0 shadow-sm">
              <Card.Body>
                <div className="d-flex align-items-center justify-content-between mb-3">
                  <div className="fw-semibold">{mod.label}</div>
                  <Form.Check
                    type="checkbox"
                    id={`mod-${mod.key}`}
                    label="Select all"
                    checked={allOn}
                    ref={(el) => {
                      if (el) {
                        el.indeterminate = someOn && !allOn;
                      }
                    }}
                    onChange={(e) => toggleModule(mod, e.target.checked)}
                  />
                </div>

                {mod.actions?.length ? (
                  <div className="d-flex flex-wrap gap-3">
                    {mod.actions.map((action) => {
                      const key = `${mod.key}.${action.key}`;
                      return (
                        <Form.Check
                          key={key}
                          type="checkbox"
                          id={key}
                          label={action.label}
                          checked={selected.has(key)}
                          onChange={() => toggle(key)}
                        />
                      );
                    })}
                  </div>
                ) : null}

                {mod.submenus?.map((sub) => (
                  <div key={sub.key} className="mt-3 pt-3 border-top">
                    <div className="text-muted small text-uppercase mb-2">
                      {sub.label}
                    </div>
                    <div className="d-flex flex-wrap gap-3">
                      {sub.actions.map((action) => {
                        const key = `${mod.key}.${sub.key}.${action.key}`;
                        return (
                          <Form.Check
                            key={key}
                            type="checkbox"
                            id={key}
                            label={action.label}
                            checked={selected.has(key)}
                            onChange={() => toggle(key)}
                          />
                        );
                      })}
                    </div>
                  </div>
                ))}
              </Card.Body>
            </Card>
          );
        })}
      </div>

      <div className="d-flex gap-2">
        <Button onClick={save} disabled={saving}>
          {saving ? 'Saving…' : 'Save privileges'}
        </Button>
        <Button
          variant="outline-secondary"
          onClick={() => router.push('/admin/access/departments')}
        >
          Back
        </Button>
      </div>
    </>
  );
}
