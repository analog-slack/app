'use client';

import { TextField, type TextFieldProps } from '../TextField/TextField';

export function TimeField(props: Omit<TextFieldProps, 'type' | 'leading'>) {
  return <TextField {...props} type="time" />;
}
