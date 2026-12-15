import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { pending } from '../story-states';
import { Badge } from './Badge';

const meta = {
  title: 'Shared/Data/Badge',
  component: Badge,
  args: { children: 'На проверке' },
} satisfies Meta<typeof Badge>;

export default meta;

type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Loading: Story = { decorators: [pending] };
export const Disabled: Story = { args: { variant: 'muted' } };
export const WithError: Story = { args: { variant: 'destructive', children: 'Ошибка' } };
export const Accent: Story = { args: { variant: 'accent' } };
