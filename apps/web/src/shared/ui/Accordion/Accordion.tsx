import type { ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';

export function Accordion({
  title,
  children,
  defaultOpen = false,
}: {
  title: string;
  children: ReactNode;
  defaultOpen?: boolean;
}) {
  return (
    <details open={defaultOpen} className="group rounded-xl border bg-card p-4 text-sm">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded font-medium focus-visible:outline-ring">
        {title}
        <ChevronDown aria-hidden className="size-4 group-open:rotate-180" />
      </summary>
      <div className="pt-3 text-muted-foreground">{children}</div>
    </details>
  );
}
