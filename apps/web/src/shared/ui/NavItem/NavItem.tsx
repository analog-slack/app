import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { Link } from '../Link/Link';

export function NavItem({
  label,
  href,
  icon: Icon,
  trailing,
  active,
  unread,
  onNavigate,
}: {
  label: string;
  href: string;
  icon?: LucideIcon;
  trailing?: ReactNode;
  active?: boolean;
  unread?: boolean;
  onNavigate?: () => void;
}) {
  return (
    <Link
      href={href}
      onNavigate={onNavigate}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'flex h-[42px] items-center gap-2 rounded-md px-3 text-foreground hover:bg-accent hover:no-underline',
        active && 'bg-secondary text-secondary-foreground',
        unread && 'font-semibold',
      )}
    >
      {Icon && <Icon aria-hidden className="size-4 shrink-0" />}
      <span className="flex-1 truncate">{label}</span>
      {trailing}
    </Link>
  );
}
