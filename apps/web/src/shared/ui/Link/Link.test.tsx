import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { ROUTES } from '@/shared/config';
import { Link } from './Link';

it('передаёт адрес', () => {
  render(<Link href={ROUTES.PROFILE}>Анна</Link>);
  expect(screen.getByRole('link', { name: 'Анна' })).toHaveAttribute('href', ROUTES.PROFILE);
});
