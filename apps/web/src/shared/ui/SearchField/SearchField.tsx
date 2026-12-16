'use client';

import { Search } from 'lucide-react';
import { TextField, type TextFieldProps } from '../TextField/TextField';

export function SearchField(props: Omit<TextFieldProps, 'type' | 'leading'>) {
  return <TextField {...props} type="search" leading={<Search aria-hidden className="size-4" />} />;
}
