'use client';

import * as Menu from '@radix-ui/react-dropdown-menu';
import type { ReactElement } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Item {
  value: string;
  label: string;
  icon?: LucideIcon;
  disabled?: boolean;
  variant?: 'default' | 'destructive';
}

export function DropdownMenu({
  trigger,
  items,
  onSelect,
}: {
  trigger: ReactElement;
  items: Item[];
  onSelect: (value: string) => void;
}) {
  return (
    <Menu.Root>
      <Menu.Trigger asChild>{trigger}</Menu.Trigger>
      <Menu.Portal>
        <Menu.Content
          sideOffset={6}
          collisionPadding={8}
          className="z-50 min-w-48 rounded-xl border bg-card p-1 text-card-foreground shadow-lg"
        >
          {items.map(({ icon: Icon, ...item }) => (
            <Menu.Item
              key={item.value}
              disabled={item.disabled}
              onSelect={() => onSelect(item.value)}
              className={cn(
                'flex cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-sm outline-none data-disabled:pointer-events-none data-disabled:opacity-50 data-highlighted:bg-accent',
                item.variant === 'destructive' && 'text-destructive',
              )}
            >
              {Icon && <Icon aria-hidden className="size-4" />}
              {item.label}
            </Menu.Item>
          ))}
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}
