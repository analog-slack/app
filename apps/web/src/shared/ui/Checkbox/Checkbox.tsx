'use client';

import { cn } from '@/lib/utils';
import type { ControlProps } from '../control';

type Props = Omit<ControlProps<'input', boolean>, 'defaultValue' | 'value' | 'type'> & {
  label: string;
};

export function Checkbox({ label, onChange, onBlur, onFocus, className, ...props }: Props) {
  return (
    <label className="inline-flex items-center gap-2 text-sm has-disabled:opacity-50">
      <input
        {...props}
        type="checkbox"
        className={cn(
          'shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-invalid:outline-2 aria-invalid:outline-destructive size-5 accent-primary',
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
