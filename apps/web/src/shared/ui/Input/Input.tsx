'use client';

import { cn } from '@/lib/utils';
import { controlClass, type ControlProps } from '../control';

export type InputProps = Omit<ControlProps<'input'>, 'type' | 'checked' | 'defaultChecked'> & {
  type?:
    | 'text'
    | 'email'
    | 'password'
    | 'search'
    | 'url'
    | 'tel'
    | 'date'
    | 'time'
    | 'number'
    | 'datetime-local';
};

export function Input({ className, onChange, onBlur, onFocus, ...props }: InputProps) {
  return (
    <input
      {...props}
      className={cn(controlClass, 'h-11', className)}
      onBlur={() => onBlur?.()}
      onFocus={() => onFocus?.()}
      onChange={(event) => onChange?.(event.currentTarget.value)}
    />
  );
}
