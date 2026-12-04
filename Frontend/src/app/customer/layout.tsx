import { CustomerPortalShell } from '@/components/layout/CustomerPortalShell';

export default function CustomerLayout({ children }: { children: React.ReactNode }) {
  return <CustomerPortalShell>{children}</CustomerPortalShell>;
}
