import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { Select } from './Select';

it('передаёт только значение поля', async () => {
  const user = userEvent.setup();
  const change = vi.fn();
  render(
    <Select label="Доступ" onChange={change}>
      <option value="private">Только я</option>
      <option value="team">Команда</option>
    </Select>,
  );
  const field = screen.getByLabelText('Доступ');
  await user.selectOptions(field, 'team');
  expect(change.mock.calls).toEqual([['team']]);
});
