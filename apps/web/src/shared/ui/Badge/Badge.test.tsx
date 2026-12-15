import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { Badge } from './Badge';

it('отображает статус', () => {
  render(<Badge variant="accent">Готово</Badge>);
  expect(screen.getByText('Готово')).toBeVisible();
});
