import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { pending, inactive, failed } from '../story-states';
import { ROUTES } from '@/shared/config';
import { Link } from './Link';

const meta = {
  title: 'Shared/Data/Link',
  component: Link,
  args: { href: ROUTES.PROFILE, children: 'Анна' },
} satisfies Meta<typeof Link>;

export default meta;

type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Loading: Story = { decorators: [pending] };
export const Disabled: Story = { decorators: [inactive] };
export const WithError: Story = { decorators: [failed] };
