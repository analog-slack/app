import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { Bold } from 'lucide-react';
import { Toolbar } from './Toolbar';

it('передаёт идентификатор команды', async () => {
  const user = userEvent.setup();
  const action = vi.fn();
  render(
    <Toolbar
      label="Текст"
      onAction={action}
      items={[{ value: 'bold', label: 'Жирный', icon: Bold }]}
    />,
  );
  await user.click(screen.getByRole('button', { name: 'Жирный' }));
  expect(action.mock.calls).toEqual([['bold']]);
});
