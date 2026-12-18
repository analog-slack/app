import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useState } from 'react';

import type { TaskChecklistItem } from '@/entities/task';
import { I18nProvider } from '@/shared/i18n';

import { TaskChecklistField, type TaskChecklistFieldProps } from './task-checklist-field';

const items: TaskChecklistItem[] = [
  { id: 'check-1', title: 'Сверстать компактный вид', done: true },
  { id: 'check-2', title: 'Сверстать полный вид', done: false },
];

function StatefulChecklist(args: TaskChecklistFieldProps) {
  const [value, setValue] = useState(args.value);
  return <TaskChecklistField {...args} value={value} onChange={setValue} />;
}

const meta = {
  component: TaskChecklistField,
  parameters: { nextjs: { appDirectory: true } },
  decorators: [
    (Story) => (
      <I18nProvider initialLocale="ru">
        <Story />
      </I18nProvider>
    ),
  ],
  args: {
    value: items,
    onChange: () => {},
  },
} satisfies Meta<typeof TaskChecklistField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: (args) => <StatefulChecklist {...args} />,
};

export const Loading: Story = {
  args: { loading: true },
};

export const Disabled: Story = {
  args: { disabled: true },
};

export const WithError: Story = {
  args: { error: 'Не удалось сохранить чеклист' },
};
