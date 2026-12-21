import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { expect, it, vi } from 'vitest';

import type { TaskChecklistItem } from '@/entities/task';
import { dictionaries, I18nProvider } from '@/shared/i18n';

import { TaskChecklistField } from './task-checklist-field';

const router = vi.hoisted(() => ({ refresh: vi.fn(), replace: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => router }));

const copy = dictionaries.ru.desk.checklist;
const initialItems: TaskChecklistItem[] = [
  { id: 'check-1', title: 'Собрать пожелания команды', done: true },
  { id: 'check-2', title: 'Зафиксировать критерии готовности', done: false },
];

function ChecklistHarness() {
  const [value, setValue] = useState<TaskChecklistItem[]>(initialItems);
  return <TaskChecklistField value={value} onChange={setValue} />;
}

it(
  'adds, toggles and removes checklist items with accessible action names',
  { timeout: 20_000 },
  async () => {
    const user = userEvent.setup();
    render(
      <I18nProvider initialLocale="ru">
        <ChecklistHarness />
      </I18nProvider>,
    );

    const input = screen.getByRole('textbox', { name: copy.newItem });
    await user.type(input, 'Проверить вёрстку{Enter}');

    const added = screen.getByRole('checkbox', { name: 'Проверить вёрстку' });
    expect(added).not.toBeChecked();
    await user.click(added);
    expect(screen.getByRole('checkbox', { name: 'Проверить вёрстку' })).toBeChecked();

    await user.click(
      screen.getByRole('button', {
        name: `${copy.remove}: Проверить вёрстку`,
      }),
    );
    expect(screen.queryByRole('checkbox', { name: 'Проверить вёрстку' })).not.toBeInTheDocument();
  },
);

it('renders loading, disabled and error states', () => {
  const { rerender } = render(
    <I18nProvider initialLocale="ru">
      <TaskChecklistField value={initialItems} onChange={() => {}} loading />
    </I18nProvider>,
  );

  expect(screen.getByRole('status')).toHaveTextContent(copy.loading);
  expect(screen.queryByRole('textbox', { name: copy.newItem })).not.toBeInTheDocument();

  rerender(
    <I18nProvider initialLocale="ru">
      <TaskChecklistField value={initialItems} onChange={() => {}} disabled />
    </I18nProvider>,
  );

  expect(screen.getByRole('checkbox', { name: initialItems[0].title })).toBeDisabled();
  expect(
    screen.getByRole('button', { name: `${copy.remove}: ${initialItems[0].title}` }),
  ).toBeDisabled();

  rerender(
    <I18nProvider initialLocale="ru">
      <TaskChecklistField
        value={initialItems}
        onChange={() => {}}
        error="Не удалось сохранить чеклист"
      />
    </I18nProvider>,
  );

  expect(screen.getByRole('alert')).toHaveTextContent('Не удалось сохранить чеклист');
});
