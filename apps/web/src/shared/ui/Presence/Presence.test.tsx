import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { Presence } from './Presence';

it('озвучивает статус', () => {
  render(<Presence variant="busy" label="Занят" />);
  expect(screen.getByRole('img', { name: 'Занят' })).toBeVisible();
});
