import type { ReactNode } from 'react';
import { CircleAlert, CircleCheck, Info } from 'lucide-react';
import { cn } from '@/lib/utils';

const icons = { default: Info, success: CircleCheck, destructive: CircleAlert };
export function Alert({
  title,
  children,
  variant = 'default',
  action,
}: {
  title: string;
  children?: ReactNode;
  variant?: keyof typeof icons;
  action?: ReactNode;
}) {
  const Icon = icons[variant],
    error = variant === 'destructive';
  return (
    <div
      role={error ? 'alert' : 'status'}
      className={cn(
        'flex items-start gap-3 rounded-xl border bg-card p-4 text-sm text-card-foreground',
        error && 'border-destructive/40 bg-destructive/5',
        variant === 'success' && 'border-primary/30 bg-accent',
      )}
    >
      <Icon
        aria-hidden
        className={cn('size-5 shrink-0 text-primary', error && 'text-destructive')}
      />
      <div className="min-w-0 flex-1 wrap-break-word">
        <div className="font-semibold">{title}</div>
        {children && <div className="mt-1 text-muted-foreground">{children}</div>}
      </div>
      {action}
    </div>
  );
}
