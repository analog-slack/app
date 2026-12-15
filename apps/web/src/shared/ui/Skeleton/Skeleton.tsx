import { cn } from '@/lib/utils';

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn('h-5 w-full rounded-md bg-muted motion-safe:animate-pulse', className)}
    />
  );
}
