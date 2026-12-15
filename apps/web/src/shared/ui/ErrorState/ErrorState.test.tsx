import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { ErrorState } from './ErrorState';

it('повторяет запрос по нажатию', async () => {
  const user = userEvent.setup();
  const retry = vi.fn();
  render(<ErrorState message="Ошибка" retryLabel="Повторить" onRetry={retry} />);
  expect(screen.getByRole('alert')).toHaveTextContent('Ошибка');
  await user.click(screen.getByRole('button', { name: 'Повторить' }));
  expect(retry).toHaveBeenCalledOnce();
});
