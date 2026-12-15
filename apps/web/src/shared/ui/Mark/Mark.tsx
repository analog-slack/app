import { cn } from '@/lib/utils';

export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 28" className={cn('size-7 text-primary', className)} aria-hidden="true">
      <rect width="28" height="28" rx="8" fill="currentColor" />
      <path d="M8 8.5h12v8.5h-6.5L10 20.5V17H8z" className="fill-primary-foreground" />
    </svg>
  );
}
