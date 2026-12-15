import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { UnreadDivider } from './UnreadDivider';

it('разделяет группы сообщений', () => {
  render(<UnreadDivider label="Новые" />);
  expect(screen.getByRole('separator', { name: 'Новые' })).toBeVisible();
});
