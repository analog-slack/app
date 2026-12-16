import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { pending, inactive, failed } from '../story-states';
import { Search } from 'lucide-react';
import { EmptyState } from './EmptyState';

const meta = {
  title: 'Shared/Feedback/EmptyState',
  component: EmptyState,
  args: { title: 'Ничего не найдено', description: 'Попробуйте другой запрос', icon: Search },
} satisfies Meta<typeof EmptyState>;

export default meta;

type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Loading: Story = { decorators: [pending] };
export const Disabled: Story = { decorators: [inactive] };
export const WithError: Story = { decorators: [failed] };
