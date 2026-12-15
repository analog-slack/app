import { cn } from '@/lib/utils';

const styles = {
  online: 'bg-primary',
  offline: 'border-2 border-muted-foreground bg-card',
  busy: 'bg-destructive',
};

export function Presence({
  label,
  variant = 'online',
}: {
  label: string;
  variant?: keyof typeof styles;
}) {
  return (
    <span
      role="img"
      aria-label={label}
      className={cn('inline-block size-3 rounded-full ring-2 ring-card', styles[variant])}
    />
  );
}
