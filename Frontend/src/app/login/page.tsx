'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button, Card, Form, Alert } from 'react-bootstrap';
import { toast } from 'react-toastify';
import { loginSchema, type LoginFormValues } from '@/lib/schemas/login';
import { useAuth } from '@/contexts/AuthContext';
import { getApiErrorMessage } from '@/lib/errors';

export default function LoginPage() {
  const { login } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({ resolver: zodResolver(loginSchema) });

  const onSubmit = async (values: LoginFormValues) => {
    setError(null);
    try {
      await login(values.username, values.password);
      toast.success('Welcome back');
    } catch (e) {
      const msg = getApiErrorMessage(e, 'Login failed');
      setError(msg);
      toast.error(msg);
    }
  };

  return (
    <div className="login-page px-3">
      <Card className="login-card">
        <Card.Body className="p-4">
          <div className="text-center mb-4">
            <i
              className="bi bi-gear-wide-connected fs-1"
              style={{ color: 'var(--jms-accent)' }}
            />
            <h1 className="h4 fw-bold mt-2 mb-0" style={{ color: 'var(--jms-primary)' }}>
              Featherfold
            </h1>
            <p className="text-muted small mb-0">Sign in to your account</p>
          </div>
          {error ? <Alert variant="danger">{error}</Alert> : null}
          <Form onSubmit={handleSubmit(onSubmit)} noValidate>
            <Form.Group className="mb-3">
              <Form.Label>Username</Form.Label>
              <Form.Control
                autoComplete="username"
                isInvalid={!!errors.username}
                {...register('username')}
              />
              <Form.Control.Feedback type="invalid">
                {errors.username?.message}
              </Form.Control.Feedback>
            </Form.Group>
            <Form.Group className="mb-4">
              <Form.Label>Password</Form.Label>
              <Form.Control
                type="password"
                autoComplete="current-password"
                isInvalid={!!errors.password}
                {...register('password')}
              />
              <Form.Control.Feedback type="invalid">
                {errors.password?.message}
              </Form.Control.Feedback>
            </Form.Group>
            <Button type="submit" className="w-100" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <span className="spinner-border spinner-border-sm me-2" />
                  Signing in…
                </>
              ) : (
                'Sign in'
              )}
            </Button>
          </Form>
        </Card.Body>
      </Card>
    </div>
  );
}