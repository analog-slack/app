import { cn } from '@/lib/utils';

export function Progress({
  label,
  value,
  variant = 'default',
}: {
  label: string;
  value: number;
  variant?: 'default' | 'destructive';
}) {
  return (
    <progress
      aria-label={label}
      max={100}
      value={Math.min(100, Math.max(0, value))}
      className={cn(
        'block h-1.5 w-full appearance-none overflow-hidden rounded-full bg-muted [&::-moz-progress-bar]:bg-primary [&::-webkit-progress-bar]:bg-muted [&::-webkit-progress-value]:bg-primary',
        variant === 'destructive' &&
          '[&::-moz-progress-bar]:bg-destructive [&::-webkit-progress-value]:bg-destructive',
      )}
    />
  );
}
