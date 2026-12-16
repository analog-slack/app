import { GripVertical } from 'lucide-react';
import type { ComponentProps } from 'react';
import { IconButton } from '../IconButton/IconButton';
import { cn } from '@/lib/utils';

export function DragHandle({
  className,
  ...props
}: Omit<ComponentProps<typeof IconButton>, 'icon'>) {
  return (
    <IconButton
      {...props}
      icon={GripVertical}
      className={cn(
        'touch-none cursor-grab text-muted-foreground active:cursor-grabbing',
        className,
      )}
    />
  );
}
