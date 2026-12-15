import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { Attachment } from './Attachment';

it('заменяет прогресс сообщением об ошибке', () => {
  const { rerender } = render(<Attachment name="Макет" details="PDF" progress={0} />);
  expect(screen.getByRole('progressbar', { name: 'Макет' })).toHaveValue(0);
  rerender(<Attachment name="Макет" details="PDF" error="Сбой" progress={40} />);
  expect(screen.queryByRole('progressbar')).toBeNull();
  expect(screen.getByRole('alert')).toHaveTextContent('Сбой');
});
