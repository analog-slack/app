import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { PasswordField } from './PasswordField';

it('передаёт только значение поля и переключает видимость пароля', async () => {
  const user = userEvent.setup();
  const change = vi.fn();
  render(<PasswordField label="Пароль" toggleLabel="Показать пароль" onChange={change} />);
  const field = screen.getByLabelText('Пароль');
  await user.type(field, 'x');
  expect(change.mock.calls).toEqual([['x']]);
  expect(field).toHaveAttribute('type', 'password');
  await user.click(screen.getByRole('button', { name: 'Показать пароль' }));
  expect(field).toHaveAttribute('type', 'text');
});
