'use client';

import * as Bar from '@radix-ui/react-toolbar';
import type { LucideIcon } from 'lucide-react';
import { IconButton } from '../IconButton/IconButton';

interface Action {
  value: string;
  icon: LucideIcon;
  label: string;
  disabled?: boolean;
  pressed?: boolean;
}

export function Toolbar({
  label,
  items,
  onAction,
}: {
  label: string;
  items: Action[];
  onAction: (value: string) => void;
}) {
  return (
    <Bar.Root aria-label={label} className="inline-flex gap-1 rounded-xl border bg-card p-1">
      {items.map((item) => (
        <Bar.Button key={item.value} disabled={item.disabled} asChild>
          <IconButton
            label={item.label}
            icon={item.icon}
            aria-pressed={item.pressed}
            variant={item.pressed ? 'secondary' : 'ghost'}
            onClick={() => onAction(item.value)}
          />
        </Bar.Button>
      ))}
    </Bar.Root>
  );
}
