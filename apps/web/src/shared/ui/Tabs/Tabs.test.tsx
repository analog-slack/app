import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { Tabs } from './Tabs';

it('передаёт значение при переходе стрелкой', async () => {
  const user = userEvent.setup();
  const change = vi.fn();
  render(
    <Tabs
      label="Разделы"
      items={[
        { label: 'Все', value: 'all', content: 'Список' },
        { label: 'Мои', value: 'mine', content: 'Выбор' },
      ]}
      onChange={change}
    />,
  );
  await user.click(screen.getByRole('tab', { name: 'Все' }));
  await user.keyboard('{ArrowRight}');
  expect(await screen.findByText('Выбор')).toBeVisible();
  expect(change.mock.calls).toEqual([['mine']]);
});
