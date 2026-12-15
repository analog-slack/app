import { Clock, Check, CheckCheck, CircleAlert } from 'lucide-react';
import { cn } from '@/lib/utils';

const icons = { sending: Clock, sent: Check, delivered: CheckCheck, error: CircleAlert };
export function DeliveryStatus({ label, variant }: { label: string; variant: keyof typeof icons }) {
  const Icon = icons[variant];
  return (
    <span
      role="status"
      className={cn(
        'inline-flex items-center gap-1 text-xs font-medium text-muted-foreground',
        variant === 'error' && 'text-destructive',
        variant === 'delivered' && 'text-primary',
      )}
    >
      <Icon aria-hidden className="size-4" />
      {label}
    </span>
  );
}
