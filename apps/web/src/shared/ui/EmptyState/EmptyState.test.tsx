import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { EmptyState } from './EmptyState';

it('показывает подсказку для пустого списка', () => {
  render(<EmptyState title="Нет результатов" description="Измените фильтр" />);
  expect(screen.getByRole('status')).toHaveTextContent('Измените фильтр');
});
