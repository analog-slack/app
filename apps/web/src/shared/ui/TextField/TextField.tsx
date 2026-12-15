'use client';

import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { Field, type FieldProps } from '../Field/Field';
import { Input, type InputProps } from '../Input/Input';

export type TextFieldProps = InputProps &
  FieldProps & { leading?: ReactNode; trailing?: ReactNode };
export function TextField({
  id,
  label,
  error,
  leading,
  trailing,
  className,
  'aria-describedby': description,
  ...props
}: TextFieldProps) {
  return (
    <Field id={id} label={label} error={error} aria-describedby={description}>
      {(attributes) => (
        <div className="relative">
          {leading && (
            <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-muted-foreground">
              {leading}
            </span>
          )}
          <Input
            {...props}
            {...attributes}
            className={cn(leading && 'pl-10', trailing && 'pr-12', className)}
          />
          {trailing && (
            <span className="absolute inset-y-0 right-1 flex items-center">{trailing}</span>
          )}
        </div>
      )}
    </Field>
  );
}
