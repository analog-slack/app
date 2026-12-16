'use client';

import { cn } from '@/lib/utils';
import type { ControlProps } from '../control';

type Props = Omit<ControlProps<'input', string>, 'defaultValue' | 'value' | 'type'> & {
  label: string;
  value: string;
};

export function Radio({ label, onChange, onBlur, onFocus, className, ...props }: Props) {
  return (
    <label className="inline-flex items-center gap-2 text-sm has-disabled:opacity-50">
      <input
        {...props}
        type="radio"
        className={cn(
          'shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-invalid:outline-2 aria-invalid:outline-destructive size-5 accent-primary',
          className,
        )}
        onBlur={() => onBlur?.()}
        onFocus={() => onFocus?.()}
        onChange={(event) => onChange?.(event.currentTarget.value)}
      />
      {label}
    </label>
  );
}
