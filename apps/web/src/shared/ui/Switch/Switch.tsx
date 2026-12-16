'use client';

import { cn } from '@/lib/utils';
import type { ControlProps } from '../control';

type Props = Omit<ControlProps<'input', boolean>, 'defaultValue' | 'value' | 'type'> & {
  label: string;
};

export function Switch({ label, onChange, onBlur, onFocus, className, ...props }: Props) {
  return (
    <label className="inline-flex items-center gap-2 text-sm has-disabled:opacity-50">
      <input
        {...props}
        type="checkbox"
        role="switch"
        className={cn(
          'shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-invalid:outline-2 aria-invalid:outline-destructive h-6 w-10 appearance-none rounded-full bg-muted-foreground p-1 checked:bg-primary after:block after:size-4 after:rounded-full after:bg-background after:transition-transform checked:after:translate-x-4 forced-colors:appearance-auto',
          className,
        )}
        onBlur={() => onBlur?.()}
        onFocus={() => onFocus?.()}
        onChange={(event) => onChange?.(event.currentTarget.checked)}
      />
      {label}
    </label>
  );
}
