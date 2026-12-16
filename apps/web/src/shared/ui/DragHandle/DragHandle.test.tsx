import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { DragHandle } from './DragHandle';

it('обрабатывает действие с клавиатуры', async () => {
  const user = userEvent.setup();
  const click = vi.fn();
  render(<DragHandle label="Переместить" onClick={click} />);
  screen.getByRole('button', { name: 'Переместить' }).focus();
  await user.keyboard('{Enter}');
  expect(click).toHaveBeenCalledOnce();
});
