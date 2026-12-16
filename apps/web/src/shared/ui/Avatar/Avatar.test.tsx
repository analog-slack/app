import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { Avatar } from './Avatar';

it('формирует инициалы', () => {
  render(<Avatar name="Анна Громова" />);
  expect(screen.getByRole('img', { name: 'Анна Громова' })).toHaveTextContent('АГ');
});
