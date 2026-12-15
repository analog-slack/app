import { cn } from '@/lib/utils';

export function Counter({
  count,
  max = 99,
  variant = 'default',
}: {
  count: number;
  max?: number;
  variant?: 'default' | 'mention' | 'muted';
}) {
  return (
    <span
      className={cn(
        'inline-flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-xs font-semibold tabular-nums',
        variant === 'default' && 'bg-primary text-primary-foreground',
        variant === 'mention' && 'bg-destructive text-primary-foreground',
        variant === 'muted' && 'bg-muted text-muted-foreground',
      )}
    >
      {count > max ? (
        <>
          <span aria-hidden>{max}+</span>
          <span className="sr-only">{count}</span>
        </>
      ) : (
        count
      )}
    </span>
  );
}
