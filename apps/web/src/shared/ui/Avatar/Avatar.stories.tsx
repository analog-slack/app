import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { pending, inactive, failed } from '../story-states';
import { Presence } from '../Presence/Presence';
import { Avatar } from './Avatar';

const meta = {
  title: 'Shared/Data/Avatar',
  component: Avatar,
  args: { name: 'Анна Громова' },
} satisfies Meta<typeof Avatar>;

export default meta;

type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Loading: Story = { decorators: [pending] };
export const Disabled: Story = { decorators: [inactive] };
export const WithError: Story = { decorators: [failed] };
export const Online: Story = { args: { presence: <Presence label="В сети" /> } };
