import { ChevronRight } from 'lucide-react';
import { Link } from '../Link/Link';

export function Breadcrumbs({
  label,
  items,
  current,
}: {
  label: string;
  items: { href: string; label: string }[];
  current: string;
}) {
  return (
    <nav aria-label={label}>
      <ol className="flex flex-wrap items-center gap-2 text-sm">
        {items.map((item) => (
          <li key={item.href} className="inline-flex items-center gap-2">
            <Link variant="muted" href={item.href}>
              {item.label}
            </Link>
            <ChevronRight aria-hidden className="size-4 text-muted-foreground" />
          </li>
        ))}
        <li aria-current="page" className="font-medium">
          {current}
        </li>
      </ol>
    </nav>
  );
}
