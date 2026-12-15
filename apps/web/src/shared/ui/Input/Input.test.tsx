import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { Input } from './Input';

it('передаёт только значение поля', async () => {
  const user = userEvent.setup();
  const change = vi.fn();
  render(<Input aria-label="Название" onChange={change} />);
  const field = screen.getByLabelText('Название');
  await user.type(field, 'x');
  expect(change.mock.calls).toEqual([['x']]);
});
