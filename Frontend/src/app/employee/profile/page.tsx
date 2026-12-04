'use client';

import { Card, Form } from 'react-bootstrap';
import { PageHeader } from '@/components/ui/PageHeader';
import { useAuth } from '@/contexts/AuthContext';

export default function EmployeeProfilePage() {
  const { user } = useAuth();

  return (
    <>
      <PageHeader title="My profile" />
      <Card className="border-0 shadow-sm" style={{ maxWidth: 480 }}>
        <Card.Body>
          <Form.Group className="mb-3">
            <Form.Label>Name</Form.Label>
            <Form.Control readOnly value={user?.name ?? ''} />
          </Form.Group>
          <Form.Group className="mb-3">
            <Form.Label>Email</Form.Label>
            <Form.Control readOnly value={user?.email ?? ''} />
          </Form.Group>
          <Form.Group className="mb-0">
            <Form.Label>Username</Form.Label>
            <Form.Control readOnly value={user?.username ?? ''} />
          </Form.Group>
        </Card.Body>
      </Card>
    </>
  );
}