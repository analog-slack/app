import { cn } from '@/lib/utils';
import type { ReactNode } from 'react';

const styles = {
  default: 'bg-secondary text-secondary-foreground',
  accent: 'bg-primary/10 text-primary',
  muted: 'bg-muted text-muted-foreground',
  destructive: 'bg-destructive/10 text-destructive',
};

export function Badge({
  children,
  variant = 'default',
}: {
  children: ReactNode;
  variant?: keyof typeof styles;
}) {
  return (
    <span
      className={cn(
        'inline-flex h-6 items-center rounded-md px-2 text-xs font-medium',
        styles[variant],
      )}
    >
      {children}
    </span>
  );
}
