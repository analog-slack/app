import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { Alert } from './Alert';

it('объявляет ошибку как предупреждение', () => {
  render(<Alert title="Ошибка" variant="destructive" />);
  expect(screen.getByRole('alert')).toHaveTextContent('Ошибка');
});
