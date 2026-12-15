'use client';

import * as Menu from '@radix-ui/react-dropdown-menu';
import type { LucideIcon } from 'lucide-react';
import Link from 'next/link';
import type { ReactElement, ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface Item {
  value: string;
  label: ReactNode;
  icon?: LucideIcon;
  href?: string;
  disabled?: boolean;
  separator?: boolean;
  keepOpen?: boolean;
  variant?: 'default' | 'destructive';
}

export function DropdownMenu({
  trigger,
  items,
  onSelect,
  align = 'center',
  footer,
}: {
  trigger: ReactElement;
  items: Item[];
  onSelect?: (value: string) => void;
  align?: 'start' | 'center' | 'end';
  footer?: ReactNode;
}) {
  return (
    <Menu.Root>
      <Menu.Trigger asChild>{trigger}</Menu.Trigger>
      <Menu.Portal>
        <Menu.Content
          align={align}
          sideOffset={6}
          collisionPadding={8}
          className="z-50 max-h-[var(--radix-dropdown-menu-content-available-height)] min-w-48 max-w-[calc(100vw-1rem)] overflow-y-auto rounded-xl border bg-card p-1 text-card-foreground shadow-lg"
        >
          {items.map(({ icon: Icon, ...item }) => {
            const content = (
              <>
                {Icon && <Icon aria-hidden className="size-4 shrink-0" />}
                {item.label}
              </>
            );
            return (
              <div key={item.value}>
                {item.separator && <Menu.Separator className="my-1 h-px bg-border" />}
                <Menu.Item
                  asChild={Boolean(item.href)}
                  disabled={item.disabled}
                  onSelect={(event) => {
                    if (item.keepOpen) event.preventDefault();
                    onSelect?.(item.value);
                  }}
                  className={cn(
                    'flex cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-sm outline-none data-disabled:pointer-events-none data-disabled:opacity-50 data-highlighted:bg-accent',
                    item.variant === 'destructive' && 'text-destructive',
                  )}
                >
                  {item.href ? <Link href={item.href}>{content}</Link> : content}
                </Menu.Item>
              </div>
            );
          })}
          {footer}
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}
