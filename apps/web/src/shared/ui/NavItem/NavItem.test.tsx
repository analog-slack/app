import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { ROUTES } from '@/shared/config';
import { NavItem } from './NavItem';

it('отметка активной ссылки', () => {
  render(<NavItem active label="Профиль" href={ROUTES.PROFILE} />);
  expect(screen.getByRole('link', { current: 'page' })).toHaveTextContent('Профиль');
});
