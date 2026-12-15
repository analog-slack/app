import type { ComponentProps, HTMLAttributes } from 'react';
export const controlClass =
  'block w-full rounded-md border border-input bg-card px-3 text-sm text-card-foreground transition-colors placeholder:text-muted-foreground outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 aria-invalid:border-destructive disabled:cursor-not-allowed disabled:opacity-50';
export type ControlProps<T extends 'input' | 'textarea' | 'select', Value = string> = Omit<
  ComponentProps<T>,
  | Extract<keyof HTMLAttributes<HTMLElement>, `on${string}`>
  | 'onChange'
  | 'value'
  | 'defaultValue'
  | 'multiple'
> & {
  value?: string;
  defaultValue?: string;
  onChange?: (value: Value) => void;
  onBlur?: () => void;
  onFocus?: () => void;
};
