import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { pending, inactive, failed } from '../story-states';
import { UnreadDivider } from './UnreadDivider';

const meta = {
  title: 'Shared/Data/UnreadDivider',
  component: UnreadDivider,
  args: { label: 'Непрочитанные' },
} satisfies Meta<typeof UnreadDivider>;

export default meta;

type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Loading: Story = { decorators: [pending] };
export const Disabled: Story = { decorators: [inactive] };
export const WithError: Story = { decorators: [failed] };
