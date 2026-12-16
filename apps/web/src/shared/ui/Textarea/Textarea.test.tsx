import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { Textarea } from './Textarea';

it('передаёт только значение поля', async () => {
  const user = userEvent.setup();
  const change = vi.fn();
  render(<Textarea label="Описание" onChange={change} />);
  const field = screen.getByLabelText('Описание');
  await user.type(field, 'x');
  expect(change.mock.calls).toEqual([['x']]);
});
