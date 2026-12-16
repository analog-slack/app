import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { Accordion } from './Accordion';

it('раскрывается по нажатию на заголовок', async () => {
  const user = userEvent.setup();
  render(<Accordion title="Подробнее">Содержимое</Accordion>);
  expect(screen.getByText('Содержимое')).not.toBeVisible();
  await user.click(screen.getByText('Подробнее'));
  expect(screen.getByText('Содержимое')).toBeVisible();
});
