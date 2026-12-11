import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Sign in · FeatherFold',
  description:
    'FeatherFold — craft and packaging production workspace for jobs, stock, and shop-floor teams.',
};

export default function LoginLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div className="login-root">{children}</div>;
}
