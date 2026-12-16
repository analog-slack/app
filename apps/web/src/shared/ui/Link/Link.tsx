import NextLink from 'next/link';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

export function Link({
  className,
  variant = 'default',
  ...props
}: ComponentProps<typeof NextLink> & { variant?: 'default' | 'muted' | 'destructive' }) {
  return (
    <NextLink
      {...props}
      className={cn(
        'rounded-sm text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
        variant === 'muted' && 'text-muted-foreground',
        variant === 'destructive' && 'text-destructive',
        className,
      )}
    />
  );
}
