import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { Card } from './Card';

it('отображает содержимое', () => {
  render(
    <Card>
      <h2>Релиз</h2>
    </Card>,
  );
  expect(screen.getByRole('heading', { name: 'Релиз' })).toBeVisible();
});
