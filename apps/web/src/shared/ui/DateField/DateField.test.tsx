import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { DateField } from './DateField';

it('передаёт только значение поля', async () => {
  const user = userEvent.setup();
  const change = vi.fn();
  render(<DateField label="Дата" onChange={change} />);
  const field = screen.getByLabelText('Дата');
  await user.type(field, '2026-12-15');
  expect(change.mock.calls).toEqual([['2026-12-15']]);
});
