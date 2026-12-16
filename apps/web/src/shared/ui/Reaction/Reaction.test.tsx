import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { Reaction } from './Reaction';

it('передаёт новое состояние', async () => {
  const user = userEvent.setup();
  const change = vi.fn();
  render(<Reaction label="Нравится" count={2} emoji="👍" selected onChange={change} />);
  await user.click(screen.getByRole('button', { pressed: true }));
  expect(change.mock.calls).toEqual([[false]]);
});
