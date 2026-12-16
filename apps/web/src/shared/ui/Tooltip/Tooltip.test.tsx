import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { Button } from '../Button/Button';
import { Tooltip } from './Tooltip';

it('отображает подсказку при фокусе', async () => {
  const user = userEvent.setup();
  render(
    <Tooltip label="Новое">
      <Button>Создать</Button>
    </Tooltip>,
  );
  await user.tab();
  expect(await screen.findByRole('tooltip')).toHaveTextContent('Новое');
});
