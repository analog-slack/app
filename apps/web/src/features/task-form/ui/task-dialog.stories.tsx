import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { within } from 'storybook/test';

import {
  createDefaultColumns,
  createDefaultTaskTags,
  type Task,
  type TaskAssignee,
} from '@/entities/task';
import { I18nProvider } from '@/shared/i18n';

import { TaskDialog } from './task-dialog';

const task: Task = {
  id: 'task-1',
  title: 'Сверстать карточку задачи',
  description: 'Показать название, описание и приоритет в компактном виде.',
  status: 'inProgress',
  priority: 'high',
  assigneeId: 'member-ada',
  dueDate: '2026-12-31',
  tagIds: ['frontend', 'design'],
  checklist: [
    { id: 'task-1-1', title: 'Сверстать компактный вид', done: true },
    { id: 'task-1-2', title: 'Сверстать полный вид', done: false },
  ],
  attachments: [
    { id: 'task-1-file', name: 'Макет.pdf', size: 2_500_000, mimeType: 'application/pdf' },
  ],
  isBlocked: false,
  blockedReason: null,
};
const assignees: TaskAssignee[] = [
  { id: 'member-ada', username: 'Ada Lovelace', avatarUrl: null },
  { id: 'member-sam', username: 'Sam Lee', avatarUrl: null },
];

const meta = {
  component: TaskDialog,
  parameters: { nextjs: { appDirectory: true } },
  decorators: [
    (Story) => (
      <I18nProvider initialLocale="ru">
        <Story />
      </I18nProvider>
    ),
  ],
  args: {
    open: true,
    assignees,
    availableTags: createDefaultTaskTags(),
    columns: createDefaultColumns(),
    onOpenChange: () => {},
    onSubmit: async () => {},
    onCreateTag: async (name) => ({ id: name, key: null, name }),
  },
} satisfies Meta<typeof TaskDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Editing: Story = { args: { task } };

export const ReadOnly: Story = { args: { task, readOnly: true } };

const submit: Story['play'] = async ({ canvasElement, userEvent }) => {
  const body = within(canvasElement.ownerDocument.body);
  await userEvent.type(body.getByRole('textbox', { name: 'Название' }), 'Новая задача');
  await userEvent.click(body.getByRole('button', { name: 'Сохранить' }));
};

export const Loading: Story = {
  args: { onSubmit: () => new Promise<void>(() => {}) },
  play: submit,
};

export const WithError: Story = {
  args: {
    onSubmit: async () => {
      throw new Error('Unavailable');
    },
  },
  play: submit,
};
