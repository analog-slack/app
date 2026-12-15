import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { Toast } from './Toast';

it('закрывается по нажатию кнопки', async () => {
  const user = userEvent.setup();
  const close = vi.fn();
  render(<Toast title="Готово" dismissLabel="Закрыть" onDismiss={close} />);
  await user.click(screen.getByRole('button', { name: 'Закрыть' }));
  expect(close).toHaveBeenCalledOnce();
});
