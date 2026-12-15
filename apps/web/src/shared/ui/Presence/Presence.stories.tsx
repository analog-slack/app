import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { pending } from '../story-states';
import { Presence } from './Presence';

const meta = {
  title: 'Shared/Data/Presence',
  component: Presence,
  args: { label: 'В сети' },
} satisfies Meta<typeof Presence>;

export default meta;

type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Loading: Story = { decorators: [pending] };
export const Disabled: Story = { args: { variant: 'offline', label: 'Не в сети' } };
export const WithError: Story = { args: { variant: 'busy', label: 'Занят' } };
