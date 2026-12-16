import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { NewItems } from './NewItems';

it('обрабатывает действие с клавиатуры', async () => {
  const user = userEvent.setup();
  const click = vi.fn();
  render(<NewItems label="Новые сообщения" onClick={click} />);
  screen.getByRole('button', { name: 'Новые сообщения' }).focus();
  await user.keyboard('{Enter}');
  expect(click).toHaveBeenCalledOnce();
});
