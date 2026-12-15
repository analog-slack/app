import Link from 'next/link';

import { APP_NAME, ROUTES } from '@/shared/config';
import { cn } from '@/lib/utils';
import { Mark } from '../Mark/Mark';

export function Logo({ label, className }: { label: string; className?: string }) {
  return (
    <Link
      href={ROUTES.HOME}
      aria-label={`${APP_NAME}. ${label}`}
      className={cn(
        'inline-flex items-center gap-2 rounded-md font-display text-lg font-semibold tracking-tight focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring',
        className,
      )}
    >
      <Mark />
      <span className="hidden sm:inline">{APP_NAME}</span>
    </Link>
  );
}
