'use client';

import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button, Card, Form, Image } from 'react-bootstrap';
import { useAuth } from '@/contexts/AuthContext';
import {
  employeeSchema,
  todayDateInputValue,
  type EmployeeFormValues,
} from '@/lib/schemas/employee';
import { employeePhotoUrl } from '@/lib/employeePhoto';
import { Gender, SalaryType, UserStatus, type Employee } from '@/types';

type EmployeeFormProps = {
  initialValues?: Partial<EmployeeFormValues>;
  employee?: Pick<Employee, 'photoPath' | 'gender'> | null;
  isEdit?: boolean;
  onSubmit: (
    values: EmployeeFormValues,
    photoFile: File | null,
  ) => Promise<void>;
  onCancel: () => void;
};

export function EmployeeForm({
  initialValues,
  employee,
  isEdit = false,
  onSubmit,
  onCancel,
}: EmployeeFormProps) {
  const { isSuperAdmin } = useAuth();
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const form = useForm<EmployeeFormValues>({
    resolver: zodResolver(employeeSchema),
    defaultValues: {
      name: '',
      mobile: '',
      gender: Gender.MALE,
      joiningDate: '',
      status: UserStatus.ACTIVE,
      salaryType: SalaryType.DAILY,
      salaryAmount: 0,
      ...initialValues,
    },
  });

  // Default to today's date on the client only, after mount (avoids reading
  // the current time during prerender).
  useEffect(() => {
    if (!form.getValues('joiningDate')) {
      form.setValue('joiningDate', todayDateInputValue());
    }
  }, [form]);

  const gender = form.watch('gender');

  useEffect(() => {
    if (!photoFile) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(photoFile);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [photoFile]);

  const displayPhoto = useMemo(
    () =>
      employeePhotoUrl(
        { photoPath: employee?.photoPath, gender },
        previewUrl,
      ),
    [employee?.photoPath, gender, previewUrl],
  );

  const save = async (values: EmployeeFormValues) => {
    if (!isSuperAdmin) {
      const { salaryType: _t, salaryAmount: _a, ...rest } = values;
      await onSubmit(rest as EmployeeFormValues, photoFile);
      return;
    }
    await onSubmit(values, photoFile);
  };

  return (
    <Card className="border-0 shadow-sm">
      <Card.Body>
        <Form autoComplete="off" onSubmit={form.handleSubmit(save)}>
          <div className="d-flex flex-column gap-3">
            <div className="d-flex align-items-center gap-3">
              <Image
                src={displayPhoto}
                alt="Employee photo"
                roundedCircle
                width={88}
                height={88}
                style={{ objectFit: 'cover', background: '#f1f5f9' }}
              />
              <div className="flex-grow-1">
                <Form.Label>Photo</Form.Label>
                <Form.Control
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0] ?? null;
                    setPhotoFile(file);
                    e.target.value = '';
                  }}
                />
                <Form.Text muted>
                  Optional. If empty, a {gender === Gender.FEMALE ? 'female' : 'male'}{' '}
                  default photo is shown.
                </Form.Text>
                {photoFile ? (
                  <div className="mt-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline-secondary"
                      onClick={() => setPhotoFile(null)}
                    >
                      Clear selected photo
                    </Button>
                  </div>
                ) : null}
              </div>
            </div>
            <div>
              <Form.Label>Name</Form.Label>
              <Form.Control
                {...form.register('name')}
                isInvalid={!!form.formState.errors.name}
              />
              <Form.Control.Feedback type="invalid">
                {form.formState.errors.name?.message}
              </Form.Control.Feedback>
            </div>
            <div>
              <Form.Label>Mobile</Form.Label>
              <Form.Control
                {...form.register('mobile')}
                isInvalid={!!form.formState.errors.mobile}
              />
              <Form.Control.Feedback type="invalid">
                {form.formState.errors.mobile?.message}
              </Form.Control.Feedback>
            </div>
            <div>
              <Form.Label>Gender</Form.Label>
              <Form.Select
                {...form.register('gender')}
                isInvalid={!!form.formState.errors.gender}
              >
                <option value={Gender.MALE}>Male</option>
                <option value={Gender.FEMALE}>Female</option>
              </Form.Select>
              <Form.Control.Feedback type="invalid">
                {form.formState.errors.gender?.message}
              </Form.Control.Feedback>
            </div>
            <div>
              <Form.Label>Joining date</Form.Label>
              <Form.Control
                type="date"
                {...form.register('joiningDate')}
                isInvalid={!!form.formState.errors.joiningDate}
              />
              <Form.Control.Feedback type="invalid">
                {form.formState.errors.joiningDate?.message}
              </Form.Control.Feedback>
            </div>
            {isSuperAdmin ? (
              <>
                <div>
                  <Form.Label>Salary type</Form.Label>
                  <Form.Select
                    {...form.register('salaryType')}
                    isInvalid={!!form.formState.errors.salaryType}
                  >
                    <option value={SalaryType.DAILY}>Daily</option>
                    <option value={SalaryType.MONTHLY}>Monthly</option>
                  </Form.Select>
                  <Form.Control.Feedback type="invalid">
                    {form.formState.errors.salaryType?.message}
                  </Form.Control.Feedback>
                </div>
                <div>
                  <Form.Label>Salary amount</Form.Label>
                  <Form.Control
                    type="number"
                    min={0}
                    step="0.01"
                    {...form.register('salaryAmount')}
                    isInvalid={!!form.formState.errors.salaryAmount}
                  />
                  <Form.Control.Feedback type="invalid">
                    {form.formState.errors.salaryAmount?.message}
                  </Form.Control.Feedback>
                </div>
              </>
            ) : null}
            {isEdit ? (
              <div>
                <Form.Label>Status</Form.Label>
                <Form.Select {...form.register('status')}>
                  <option value={UserStatus.ACTIVE}>ACTIVE</option>
                  <option value={UserStatus.INACTIVE}>INACTIVE</option>
                </Form.Select>
              </div>
            ) : null}
          </div>
          <div className="d-flex gap-2 mt-4">
            <Button type="submit" disabled={form.formState.isSubmitting}>
              {isEdit ? 'Save changes' : 'Add employee'}
            </Button>
            <Button variant="outline-secondary" type="button" onClick={onCancel}>
              Back
            </Button>
          </div>
        </Form>
      </Card.Body>
    </Card>
  );
}
