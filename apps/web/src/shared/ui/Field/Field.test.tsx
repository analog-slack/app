import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { Field } from './Field';

it('связывает поле с сообщением об ошибке', () => {
  render(
    <Field label="Задача" error="Укажите название">
      {(attrs) => <input {...attrs} />}
    </Field>,
  );
  const input = screen.getByRole('textbox', { name: 'Задача' });
  expect(input).toBeInvalid();
  expect(input).toHaveAccessibleDescription('Укажите название');
});
