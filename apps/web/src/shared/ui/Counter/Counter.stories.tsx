import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { pending } from '../story-states';
import { Counter } from './Counter';

const meta = {
  title: 'Shared/Data/Counter',
  component: Counter,
  args: { count: 8 },
} satisfies Meta<typeof Counter>;

export default meta;

type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Loading: Story = { decorators: [pending] };
export const Disabled: Story = { args: { variant: 'muted' } };
export const WithError: Story = { args: { variant: 'mention' } };
export const Overflow: Story = { args: { count: 145 } };
