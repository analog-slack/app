import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { FilterChip } from './FilterChip';

it('обрабатывает действие с клавиатуры', async () => {
  const user = userEvent.setup();
  const click = vi.fn();
  render(<FilterChip label="Удалить фильтр" removeLabel="Удалить фильтр" onRemove={click} />);
  screen.getByRole('button', { name: 'Удалить фильтр' }).focus();
  await user.keyboard('{Enter}');
  expect(click).toHaveBeenCalledOnce();
});
