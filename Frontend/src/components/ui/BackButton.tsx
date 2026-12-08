'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from 'react-bootstrap';

type BackButtonProps = {
  href?: string;
  label?: string;
};

export function BackButton({ href, label = 'Back' }: BackButtonProps) {
  const router = useRouter();

  if (href) {
    return (
      <Link href={href} className="btn btn-outline-secondary">
        <i className="bi bi-arrow-left me-1" />
        {label}
      </Link>
    );
  }

  return (
    <Button
      type="button"
      variant="outline-secondary"
      onClick={() => router.back()}
    >
      <i className="bi bi-arrow-left me-1" />
      {label}
    </Button>
  );
}
