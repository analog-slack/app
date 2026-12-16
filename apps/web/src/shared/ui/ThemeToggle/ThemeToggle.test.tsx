import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { ThemeToggle } from './ThemeToggle';

it('вызывает переключение темы', async () => {
  const user = userEvent.setup();
  const change = vi.fn();
  render(<ThemeToggle label="Тема" onToggle={change} />);
  await user.click(screen.getByRole('button', { name: 'Тема' }));
  expect(change).toHaveBeenCalledOnce();
});
