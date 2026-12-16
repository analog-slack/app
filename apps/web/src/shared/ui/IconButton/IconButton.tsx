import type { ComponentProps } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '../Button/Button';

type Props = Omit<
  Extract<ComponentProps<typeof Button>, { asChild?: false }>,
  'children' | 'icon' | 'asChild'
> & { label: string; icon: LucideIcon };
export function IconButton({ label, icon, variant = 'ghost', className, ...props }: Props) {
  return (
    <Button
      {...props}
      icon={icon}
      aria-label={label}
      variant={variant}
      className={cn('aspect-square px-0', className)}
    />
  );
}
