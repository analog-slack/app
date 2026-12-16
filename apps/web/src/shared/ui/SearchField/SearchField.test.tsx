import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { SearchField } from './SearchField';

it('передаёт только значение поля', async () => {
  const user = userEvent.setup();
  const change = vi.fn();
  render(<SearchField label="Поиск" onChange={change} />);
  const field = screen.getByLabelText('Поиск');
  await user.type(field, 'x');
  expect(change.mock.calls).toEqual([['x']]);
});
