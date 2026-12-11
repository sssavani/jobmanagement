'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { Card, Image } from 'react-bootstrap';
import { toast } from 'react-toastify';
import { format } from 'date-fns';
import { PageHeader } from '@/components/ui/PageHeader';
import { BackButton } from '@/components/ui/BackButton';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { fetchEmployee } from '@/lib/api/employees';
import { employeePhotoUrl } from '@/lib/employeePhoto';
import { getApiErrorMessage } from '@/lib/errors';
import type { Employee } from '@/types';
import { Gender } from '@/types';
import { useAuth } from '@/contexts/AuthContext';

export default function EmployeeViewPage() {
  return (
    <Suspense fallback={<LoadingSpinner />}>
      <EmployeeViewContent />
    </Suspense>
  );
}

function genderLabel(gender?: Gender | null) {
  if (gender === Gender.FEMALE) return 'Female';
  if (gender === Gender.MALE) return 'Male';
  return '—';
}

function EmployeeViewContent() {
  const { isSuperAdmin } = useAuth();
  const router = useRouter();
  const params = useParams();
  const id = Number(params.id);
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      setEmployee(await fetchEmployee(id));
    } catch (e) {
      toast.error(getApiErrorMessage(e));
      router.push('/admin/employees');
    } finally {
      setLoading(false);
    }
  }, [id, router]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading || !employee) return <LoadingSpinner />;

  return (
    <>
      <PageHeader
        title={employee.name}
        subtitle={employee.employeeCode}
        actions={
          <div className="d-flex gap-2 align-items-center flex-wrap">
            <StatusBadge status={employee.status} />
            <Link
              href={`/admin/employees/${employee.id}/edit`}
              className="btn btn-sm btn-outline-primary"
            >
              Edit
            </Link>
            <BackButton href="/admin/employees" />
          </div>
        }
      />

      <Card className="border-0 shadow-sm w-100">
        <Card.Body>
          <div className="d-flex flex-column flex-sm-row align-items-sm-center gap-4 mb-4">
            <Image
              src={employeePhotoUrl(employee)}
              alt={employee.name}
              roundedCircle
              width={120}
              height={120}
              style={{ objectFit: 'cover', background: '#f1f5f9' }}
            />
            <div>
              <div className="text-muted small text-uppercase">Employee</div>
              <div className="fs-4 fw-semibold">{employee.name}</div>
              <div className="text-muted">{employee.employeeCode}</div>
            </div>
          </div>

          <div className="d-flex flex-column gap-3">
            <DetailRow label="Mobile" value={employee.mobile || '—'} />
            <DetailRow label="Gender" value={genderLabel(employee.gender)} />
            <DetailRow
              label="Status"
              value={<StatusBadge status={employee.status} />}
            />
            {isSuperAdmin ? (
              <>
                <DetailRow
                  label="Salary type"
                  value={employee.salaryType ?? 'DAILY'}
                />
                <DetailRow
                  label="Salary amount"
                  value={Number(employee.salaryAmount ?? 0).toLocaleString()}
                />
              </>
            ) : null}
            <DetailRow
              label="Joining date"
              value={
                employee.joiningDate
                  ? format(new Date(employee.joiningDate), 'dd MMM yyyy')
                  : employee.createdAt
                    ? format(new Date(employee.createdAt), 'dd MMM yyyy')
                    : '—'
              }
            />
          </div>
        </Card.Body>
      </Card>
    </>
  );
}

function DetailRow({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div>
      <div className="text-muted small text-uppercase">{label}</div>
      <div className="mt-1 fw-semibold">{value}</div>
    </div>
  );
}
