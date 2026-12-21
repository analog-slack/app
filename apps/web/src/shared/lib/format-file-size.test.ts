import { expect, it } from 'vitest';

import { formatFileSize } from './format-file-size';

it('formats file sizes for both locales', () => {
  expect(formatFileSize(0, 'ru')).toBe('0 Б');
  expect(formatFileSize(1024, 'ru')).toBe('1 КБ');
  expect(formatFileSize(1024 * 1024 * 1.5, 'ru')).toBe('1,5 МБ');
  expect(formatFileSize(0, 'en')).toBe('0 B');
  expect(formatFileSize(1024, 'en')).toBe('1 KB');
  expect(formatFileSize(1024 * 1024 * 1.5, 'en')).toBe('1.5 MB');
});
