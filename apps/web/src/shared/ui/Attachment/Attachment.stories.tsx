import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { inactive } from '../story-states';
import { Download, RotateCcw } from 'lucide-react';
import { IconButton } from '../IconButton/IconButton';
import { Attachment } from './Attachment';

const meta = {
  title: 'Shared/Feedback/Attachment',
  component: Attachment,
  args: {
    name: 'Макет.pdf',
    details: 'PDF · 2,4 МБ',
    action: <IconButton label="Скачать" icon={Download} />,
  },
} satisfies Meta<typeof Attachment>;

export default meta;

type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Loading: Story = { args: { progress: 52, action: null } };
export const Disabled: Story = { decorators: [inactive] };
export const WithError: Story = {
  args: { error: 'Ошибка загрузки', action: <IconButton label="Повторить" icon={RotateCcw} /> },
};
