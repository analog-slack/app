import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { Button } from '../Button/Button';
import { DropdownMenu } from './DropdownMenu';

it('передаёт значение выбранного действия', async () => {
  const user = userEvent.setup();
  const select = vi.fn();
  render(
    <DropdownMenu
      trigger={<Button>Меню</Button>}
      items={[{ value: 'edit', label: 'Изменить' }]}
      onSelect={select}
    />,
  );
  screen.getByRole('button').focus();
  await user.keyboard('{Enter}');
  await user.click(await screen.findByRole('menuitem', { name: 'Изменить' }));
  expect(select.mock.calls).toEqual([['edit']]);
});
