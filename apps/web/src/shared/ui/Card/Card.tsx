import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

export function Card({
  className,
  variant = 'default',
  ...props
}: ComponentProps<'div'> & { variant?: 'default' | 'dashed' | 'selected' }) {
  return (
    <div
      {...props}
      className={cn(
        'rounded-xl border bg-card p-5 text-card-foreground',
        variant === 'dashed' && 'border-dashed',
        variant === 'selected' && 'border-ring ring-2 ring-ring/30',
        className,
      )}
    />
  );
}
