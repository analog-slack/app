import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { pending, inactive, failed } from '../story-states';
import { Logo } from './Logo';

const meta = {
  title: 'Shared/Brand/Logo',
  component: Logo,
  args: { label: 'На главную' },
} satisfies Meta<typeof Logo>;

export default meta;

type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Loading: Story = { decorators: [pending] };
export const Disabled: Story = { decorators: [inactive] };
export const WithError: Story = { decorators: [failed] };
