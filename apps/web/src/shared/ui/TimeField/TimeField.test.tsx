import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { TimeField } from './TimeField';

it('передаёт только значение поля', async () => {
  const user = userEvent.setup();
  const change = vi.fn();
  render(<TimeField label="Время" onChange={change} />);
  const field = screen.getByLabelText('Время');
  await user.type(field, '12:45');
  expect(change).toHaveBeenLastCalledWith('12:45');
  for (const args of change.mock.calls) expect(args).toEqual([expect.any(String)]);
});
