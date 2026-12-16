import { LoaderCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

export function Spinner({ label, className }: { label?: string; className?: string }) {
  return (
    <LoaderCircle
      aria-hidden={!label}
      role={label ? 'status' : undefined}
      aria-label={label}
      className={cn('size-4 motion-safe:animate-spin', className)}
    />
  );
}
