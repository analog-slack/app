import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { Counter } from './Counter';

it('сохраняет точное значение', () => {
  render(<Counter count={108} />);
  expect(screen.getByText('99+')).toHaveAttribute('aria-hidden', 'true');
  expect(screen.getByText('108')).toBeInTheDocument();
});
