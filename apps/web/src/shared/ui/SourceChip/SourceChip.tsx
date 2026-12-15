import { Link2 } from 'lucide-react';
import { Link } from '../Link/Link';

export function SourceChip({ label, href }: { label: string; href: string }) {
  return (
    <Link
      href={href}
      className="inline-flex max-w-full items-center gap-1.5 rounded-full border bg-card px-2.5 py-1 text-xs hover:bg-accent"
    >
      <Link2 className="size-3.5 shrink-0" aria-hidden />
      <span className="truncate">{label}</span>
    </Link>
  );
}
