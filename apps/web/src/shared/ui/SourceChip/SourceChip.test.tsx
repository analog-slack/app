import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { ROUTES } from '@/shared/config';
import { SourceChip } from './SourceChip';

it('передаёт адрес', () => {
  render(<SourceChip href={ROUTES.PROFILE} label="Анна" />);
  expect(screen.getByRole('link', { name: 'Анна' })).toHaveAttribute('href', ROUTES.PROFILE);
});
