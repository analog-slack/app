import Image from 'next/image';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

const sizes = {
  xs: 'size-6 text-xs',
  sm: 'size-8 text-xs',
  default: 'size-10 text-sm',
  lg: 'size-12 text-base',
};
export interface AvatarProps {
  name: string;
  src?: string;
  size?: keyof typeof sizes;
  presence?: ReactNode;
}

export function Avatar({ name, src, size = 'default', presence }: AvatarProps) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => Array.from(part)[0])
    .join('')
    .toUpperCase();
  return (
    <span
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center rounded-full bg-secondary font-medium text-secondary-foreground',
        sizes[size],
      )}
    >
      {src ? (
        <Image unoptimized src={src} alt={name} fill className="rounded-full object-cover" />
      ) : (
        <span role="img" aria-label={name}>
          {initials}
        </span>
      )}
      {presence && <span className="absolute right-0 bottom-0 flex">{presence}</span>}
    </span>
  );
}
