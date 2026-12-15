import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Plus } from 'lucide-react';
import { IconButton } from './IconButton';

const meta = {
  title: 'Shared/Actions/IconButton',
  component: IconButton,
  args: { label: 'Добавить', icon: Plus },
} satisfies Meta<typeof IconButton>;

export default meta;

type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Loading: Story = { args: { loading: true } };
export const Disabled: Story = { args: { disabled: true } };
export const WithError: Story = { args: { variant: 'destructive' } };
