'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Alert, Button, Form } from 'react-bootstrap';
import { toast } from 'react-toastify';
import { loginSchema, type LoginFormValues } from '@/lib/schemas/login';
import { useAuth } from '@/contexts/AuthContext';
import { getApiErrorMessage } from '@/lib/errors';
import { BrandMark } from '@/components/ui/BrandMark';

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
    <div className="login-page">
      <div className="login-atmosphere" aria-hidden="true">
        <div className="login-corrugation" />
        <div className="login-glow login-glow--a" />
        <div className="login-glow login-glow--b" />
        <div className="login-fold login-fold--1" />
        <div className="login-fold login-fold--2" />
        <div className="login-fold login-fold--3" />
      </div>

      <div className="login-stage">
        <section className="login-brand-panel">
          <p className="login-eyebrow">Craft &amp; packaging production</p>
          <h1 className="login-brand">
            <BrandMark />
          </h1>
        </section>

        <section className="login-form-panel" aria-label="Sign in">
          <div className="login-form-inner">
            <h2 className="login-form-title">Sign in</h2>
            <p className="login-form-copy">
              Use your FeatherFold username to open the portal.
            </p>

            {error ? <Alert variant="danger">{error}</Alert> : null}

            <Form onSubmit={handleSubmit(onSubmit)} noValidate>
              <Form.Group className="mb-3">
                <Form.Label>Username</Form.Label>
                <Form.Control
                  className="login-input"
                  isInvalid={!!errors.username}
                  {...register('username')}
                  autoComplete="username"
                  suppressHydrationWarning
                />
                <Form.Control.Feedback type="invalid">
                  {errors.username?.message}
                </Form.Control.Feedback>
              </Form.Group>
              <Form.Group className="mb-4">
                <Form.Label>Password</Form.Label>
                <Form.Control
                  className="login-input"
                  type="password"
                  isInvalid={!!errors.password}
                  {...register('password')}
                  autoComplete="current-password"
                  suppressHydrationWarning
                />
                <Form.Control.Feedback type="invalid">
                  {errors.password?.message}
                </Form.Control.Feedback>
              </Form.Group>
              <Button
                type="submit"
                className="login-submit w-100"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2" />
                    Signing in…
                  </>
                ) : (
                  'Login'
                )}
              </Button>
            </Form>
          </div>
        </section>
      </div>
    </div>
  );
}
