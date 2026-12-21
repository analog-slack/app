import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useState } from 'react';

import type { TaskAttachment } from '@/entities/task';
import { I18nProvider } from '@/shared/i18n';

import { TaskAttachmentsField, type TaskAttachmentsFieldProps } from './task-attachments-field';

const attachments: TaskAttachment[] = [
  { id: 'file-1', name: 'Макет.pdf', size: 2_500_000, mimeType: 'application/pdf' },
  { id: 'file-2', name: 'screen.png', size: 180_000, mimeType: 'image/png' },
];

function StatefulAttachments(args: TaskAttachmentsFieldProps) {
  const [value, setValue] = useState(args.value);
  return <TaskAttachmentsField {...args} value={value} onChange={setValue} />;
}

const meta = {
  component: TaskAttachmentsField,
  parameters: { nextjs: { appDirectory: true } },
  decorators: [
    (Story) => (
      <I18nProvider initialLocale="ru">
        <Story />
      </I18nProvider>
    ),
  ],
  args: {
    value: attachments,
    onChange: () => {},
  },
} satisfies Meta<typeof TaskAttachmentsField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: (args) => <StatefulAttachments {...args} />,
};

export const Loading: Story = {
  args: { loading: true },
};

export const Disabled: Story = {
  args: { disabled: true },
};

export const WithError: Story = {
  args: { error: 'Не удалось прикрепить файл' },
};
