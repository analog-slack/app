import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { pending, inactive, failed } from '../story-states';
import { ROUTES } from '@/shared/config';
import { Users } from 'lucide-react';
import { Counter } from '../Counter/Counter';
import { NavItem } from './NavItem';

const meta = {
  title: 'Shared/Navigation/NavItem',
  component: NavItem,
  args: { label: 'Команда', href: ROUTES.PROFILE, icon: Users },
} satisfies Meta<typeof NavItem>;

export default meta;

type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Loading: Story = { decorators: [pending] };
export const Disabled: Story = { decorators: [inactive] };
export const WithError: Story = { decorators: [failed] };
export const Active: Story = { args: { active: true } };
export const Unread: Story = { args: { unread: true, trailing: <Counter count={3} /> } };
