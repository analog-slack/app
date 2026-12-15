'use client';

import { cn } from '@/lib/utils';
import { controlClass, type ControlProps } from '../control';
import { Field, type FieldProps } from '../Field/Field';

export function Textarea({
  id,
  label,
  error,
  onChange,
  onBlur,
  onFocus,
  className,
  'aria-describedby': description,
  ...props
}: ControlProps<'textarea'> & FieldProps) {
  return (
    <Field id={id} label={label} error={error} aria-describedby={description}>
      {(attributes) => (
        <textarea
          {...props}
          {...attributes}
          className={cn(controlClass, 'min-h-24 resize-y py-2', className)}
          onBlur={() => onBlur?.()}
          onFocus={() => onFocus?.()}
          onChange={(event) => onChange?.(event.currentTarget.value)}
        />
      )}
    </Field>
  );
}
