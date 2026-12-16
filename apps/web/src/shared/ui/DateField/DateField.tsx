'use client';

import { TextField, type TextFieldProps } from '../TextField/TextField';

export function DateField(props: Omit<TextFieldProps, 'type' | 'leading'>) {
  return <TextField {...props} type="date" />;
}
