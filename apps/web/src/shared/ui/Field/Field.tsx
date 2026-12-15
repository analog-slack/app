import { useId, type ReactNode } from 'react';
import { InlineError } from '../InlineError/InlineError';

export interface FieldProps {
  id?: string;
  label: string;
  error?: string;
  'aria-describedby'?: string;
}
interface FieldAttributes {
  id: string;
  'aria-invalid'?: boolean;
  'aria-describedby'?: string;
}

export function Field({
  id,
  label,
  error,
  'aria-describedby': description,
  children,
}: FieldProps & { children: (attributes: FieldAttributes) => ReactNode }) {
  const generatedId = useId();
  const controlId = id ?? generatedId;
  const errorId = error ? controlId + '-error' : undefined;
  return (
    <div className="grid min-w-0 gap-1.5">
      <label htmlFor={controlId} className="text-sm font-medium">
        {label}
      </label>
      {children({
        id: controlId,
        'aria-invalid': error ? true : undefined,
        'aria-describedby': [description, errorId].filter(Boolean).join(' ') || undefined,
      })}
      {error && <InlineError id={errorId}>{error}</InlineError>}
    </div>
  );
}
