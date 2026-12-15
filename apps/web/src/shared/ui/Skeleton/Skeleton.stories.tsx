import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { inactive, failed } from '../story-states';
import { Skeleton } from './Skeleton';

const meta = {
  title: 'Shared/Feedback/Skeleton',
  component: Skeleton,
  args: { className: 'h-10 w-60' },
} satisfies Meta<typeof Skeleton>;

export default meta;

type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Loading: Story = { args: { className: 'size-10 rounded-full' } };
export const Disabled: Story = { decorators: [inactive] };
export const WithError: Story = { decorators: [failed] };
