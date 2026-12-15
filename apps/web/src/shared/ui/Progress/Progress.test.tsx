import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { Progress } from './Progress';

it('ограничивает процент значением 100', () => {
  render(<Progress label="Загрузка" value={109} />);
  expect(screen.getByRole('progressbar', { name: 'Загрузка' })).toHaveValue(100);
});
