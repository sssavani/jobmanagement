'use client';

import { AuthProvider } from '@/contexts/AuthContext';
import { ToastContainer } from 'react-toastify';

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      {children}
      <ToastContainer
        position="top-right"
        autoClose={4000}
        hideProgressBar={false}
        theme="colored"
      />
    </AuthProvider>
  );
}