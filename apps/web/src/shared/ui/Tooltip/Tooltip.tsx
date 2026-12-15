'use client';

import * as Tip from '@radix-ui/react-tooltip';
import type { ReactElement } from 'react';

export function Tooltip({
  children,
  label,
  side = 'top',
}: {
  children: ReactElement;
  label: string;
  side?: 'top' | 'bottom' | 'left' | 'right';
}) {
  return (
    <Tip.Provider delayDuration={350}>
      <Tip.Root>
        <Tip.Trigger asChild>{children}</Tip.Trigger>
        <Tip.Portal>
          <Tip.Content
            side={side}
            sideOffset={6}
            collisionPadding={8}
            className="z-50 max-w-xs rounded-md bg-foreground px-2.5 py-1.5 text-xs font-medium text-background shadow-md"
          >
            {label}
          </Tip.Content>
        </Tip.Portal>
      </Tip.Root>
    </Tip.Provider>
  );
}
