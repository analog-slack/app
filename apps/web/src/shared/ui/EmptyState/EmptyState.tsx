import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Card } from '../Card/Card';

export function EmptyState({
  title,
  description,
  icon: Icon,
  action,
}: {
  title: string;
  description?: string;
  icon?: LucideIcon;
  action?: ReactNode;
}) {
  return (
    <Card variant="dashed" className="grid justify-items-center gap-3 py-10 text-center">
      {Icon && <Icon aria-hidden className="size-8 text-muted-foreground" />}
      <div role="status">
        <p className="font-display text-lg font-semibold">{title}</p>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      {action}
    </Card>
  );
}
