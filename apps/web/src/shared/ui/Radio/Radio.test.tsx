import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { Radio } from './Radio';

it('отдаёт только выбранное значение', async () => {
  const user = userEvent.setup();
  const change = vi.fn();
  render(<Radio label="Уведомления" value="all" onChange={change} />);
  const input = screen.getByRole('radio', { name: 'Уведомления' });
  await user.click(input);
  expect(input).toBeChecked();
  expect(change.mock.calls).toEqual([['all']]);
});
