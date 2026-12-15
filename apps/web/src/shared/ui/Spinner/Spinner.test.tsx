import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { Spinner } from './Spinner';

it('озвучивает загрузку только при наличии подписи', () => {
  const { rerender } = render(<Spinner label="Загрузка" />);
  expect(screen.getByRole('status', { name: 'Загрузка' })).toBeVisible();
  rerender(<Spinner />);
  expect(screen.queryByRole('status')).toBeNull();
});
