import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { Activity } from './Activity';

it('сообщает об активности', () => {
  render(<Activity label="Печатает" />);
  expect(screen.getByRole('status')).toHaveTextContent('Печатает');
});
