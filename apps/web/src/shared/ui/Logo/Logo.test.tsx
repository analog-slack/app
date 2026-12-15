import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { ROUTES } from '@/shared/config';
import { Logo } from './Logo';

it('ведёт на главную страницу', () => {
  render(<Logo label="На главную" />);
  expect(screen.getByRole('link', { name: /На главную/ })).toHaveAttribute('href', ROUTES.HOME);
});
