'use client';

import type { ReactNode } from 'react';

import { cn } from '@/lib';
import { LocaleSwitch, useI18n } from '@/shared/i18n';
import { ThemeToggle } from '@/shared/theme';
import { Logo } from '@/shared/ui';

export function AuthHeader({
  navigation,
  account,
}: {
  navigation?: ReactNode;
  account?: ReactNode;
}) {
  const { t } = useI18n();

  return (
    <header
      className={cn(
        'mx-auto flex h-16 w-full shrink-0 items-center justify-between px-4 sm:px-6',
        account ? 'border-b bg-card' : 'max-w-6xl',
      )}
    >
      <div className="flex items-center gap-2">
        {navigation}
        <Logo label={t.header.home} />
      </div>
      <div className="flex items-center gap-1">
        <LocaleSwitch />
        <ThemeToggle />
        {account}
      </div>
    </header>
  );
}

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <AuthHeader />
      <main className="flex flex-1 items-start justify-center px-4 pt-10 pb-16 sm:pt-20">
        <div className="w-full max-w-sm">{children}</div>
      </main>
    </div>
  );
}
