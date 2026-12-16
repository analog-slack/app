import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { Checkbox } from './Checkbox';

it('отдаёт только новое состояние', async () => {
  const user = userEvent.setup();
  const change = vi.fn();
  render(<Checkbox label="Уведомления" onChange={change} />);
  const input = screen.getByRole('checkbox', { name: 'Уведомления' });
  await user.click(input);
  expect(input).toBeChecked();
  expect(change.mock.calls).toEqual([[true]]);
});
