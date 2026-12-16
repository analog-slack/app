import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { ROUTES } from '@/shared/config';
import { Mention } from './Mention';

it('передаёт адрес', () => {
  render(<Mention href={ROUTES.PROFILE} name="Анна" />);
  expect(screen.getByRole('link', { name: '@Анна' })).toHaveAttribute('href', ROUTES.PROFILE);
});
