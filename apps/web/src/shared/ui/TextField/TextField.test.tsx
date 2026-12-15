import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { TextField } from './TextField';

it('передаёт только значение поля', async () => {
  const user = userEvent.setup();
  const change = vi.fn();
  render(<TextField label="Название" onChange={change} />);
  const field = screen.getByLabelText('Название');
  await user.type(field, 'x');
  expect(change.mock.calls).toEqual([['x']]);
});

it('скрывает события фокуса и связывает поле с ошибкой', async () => {
  const user = userEvent.setup();
  const focus = vi.fn();
  const blur = vi.fn();
  render(<TextField id="name" label="Name" onFocus={focus} onBlur={blur} error="Required" />);
  const field = screen.getByRole('textbox', { name: 'Name' });
  expect(field).toBeInvalid();
  expect(field).toHaveAccessibleDescription('Required');
  await user.tab();
  await user.tab();
  expect(focus.mock.calls).toEqual([[]]);
  expect(blur.mock.calls).toEqual([[]]);
});
