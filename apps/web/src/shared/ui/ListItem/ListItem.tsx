import type { ReactNode } from 'react';

export function ListItem({
  title,
  description,
  leading,
  trailing,
}: {
  title: ReactNode;
  description?: ReactNode;
  leading?: ReactNode;
  trailing?: ReactNode;
}) {
  return (
    <li className="flex items-center gap-3 rounded-lg px-3 py-2">
      {leading}
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-medium">{title}</div>
        {description && <div className="truncate text-sm text-muted-foreground">{description}</div>}
      </div>
      {trailing}
    </li>
  );
}
