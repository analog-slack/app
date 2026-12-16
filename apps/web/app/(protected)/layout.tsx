import type { ReactNode } from 'react';

import { AuthBoundary } from '@/features/auth';
import { AppShell } from '@/widgets/app-shell';

export default function ProtectedLayout({ children }: { children: ReactNode }) {
  return (
    <AuthBoundary mode="protected">
      <AppShell>{children}</AppShell>
    </AuthBoundary>
  );
}
