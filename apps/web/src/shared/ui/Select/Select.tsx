'use client';

import { cn } from '@/lib/utils';
import { controlClass, type ControlProps } from '../control';
import { Field, type FieldProps } from '../Field/Field';

export function Select({
  id,
  label,
  error,
  onChange,
  onBlur,
  onFocus,
  className,
  'aria-describedby': description,
  ...props
}: ControlProps<'select'> & FieldProps) {
  return (
    <Field id={id} label={label} error={error} aria-describedby={description}>
      {(attributes) => (
        <select
          {...props}
          {...attributes}
          className={cn(controlClass, 'h-11', className)}
          onBlur={() => onBlur?.()}
          onFocus={() => onFocus?.()}
          onChange={(event) => onChange?.(event.currentTarget.value)}
        />
      )}
    </Field>
  );
}
