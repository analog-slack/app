import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { pending, inactive, failed } from '../story-states';
import { ROUTES } from '@/shared/config';
import { Mention } from './Mention';

const meta = {
  title: 'Shared/Data/Mention',
  component: Mention,
  args: { href: ROUTES.PROFILE, name: 'Анна' },
} satisfies Meta<typeof Mention>;

export default meta;

type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Loading: Story = { decorators: [pending] };
export const Disabled: Story = { decorators: [inactive] };
export const WithError: Story = { decorators: [failed] };
