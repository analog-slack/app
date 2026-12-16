import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { InlineError } from './InlineError';

it('объявляет текст ошибки', () => {
  render(<InlineError>Не заполнено</InlineError>);
  expect(screen.getByRole('alert')).toHaveTextContent('Не заполнено');
});
