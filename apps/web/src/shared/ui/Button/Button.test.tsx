import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { Button } from './Button';

it('блокирует повторное нажатие во время отправки', async () => {
  const user = userEvent.setup();
  const click = vi.fn();
  render(
    <Button loading onClick={click}>
      Сохранить
    </Button>,
  );
  const button = screen.getByRole('button', { name: 'Сохранить' });
  expect(button).toBeDisabled();
  await user.click(button);
  expect(click).not.toHaveBeenCalled();
});
