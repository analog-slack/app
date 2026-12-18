import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { createDefaultColumns } from '@/entities/task';
import { I18nProvider } from '@/shared/i18n';

import { BoardColumnsDialog } from './board-columns-dialog';

const meta = {
  component: BoardColumnsDialog,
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
    columns: createDefaultColumns(),
    taskCountByColumn: { todo: 2, inProgress: 1, review: 1, done: 1 },
    onOpenChange: () => {},
    onSubmit: () => {},
  },
} satisfies Meta<typeof BoardColumnsDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Loading: Story = { args: { loading: true } };
export const Disabled: Story = { args: { disabled: true } };
export const WithError: Story = {
  args: { error: 'Не удалось сохранить колонки. Попробуйте ещё раз.' },
};
