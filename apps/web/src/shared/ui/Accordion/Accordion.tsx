import type { ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

export function Accordion({
  title,
  children,
  defaultOpen = false,
  variant = 'default',
}: {
  title: ReactNode;
  children: ReactNode;
  defaultOpen?: boolean;
  variant?: 'default' | 'sidebar';
}) {
  const sidebar = variant === 'sidebar';
  return (
    <details
      open={defaultOpen}
      className={cn('group text-sm', !sidebar && 'rounded-xl border bg-card p-4')}
    >
      <summary
        className={cn(
          'flex cursor-pointer list-none items-center justify-between gap-3 rounded font-medium focus-visible:outline-ring',
          sidebar && 'rounded-md px-3 py-2.5 hover:bg-accent',
        )}
      >
        {title}
        <ChevronDown aria-hidden className="size-4 shrink-0 group-open:rotate-180" />
      </summary>
      <div className={cn('text-muted-foreground', sidebar ? 'ml-5 border-l pl-2' : 'pt-3')}>
        {children}
      </div>
    </details>
  );
}
