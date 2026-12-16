import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { pending, inactive, failed } from '../story-states';
import { AvatarGroup } from './AvatarGroup';

const meta = {
  title: 'Shared/Data/AvatarGroup',
  component: AvatarGroup,
  args: {
    label: 'Участники',
    items: [
      { name: 'Анна Громова', id: 'a' },
      { name: 'Павел Орлов', id: 'b' },
      { name: 'Олег Петров', id: 'c' },
    ],
    max: 2,
  },
} satisfies Meta<typeof AvatarGroup>;

export default meta;

type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Loading: Story = { decorators: [pending] };
export const Disabled: Story = { decorators: [inactive] };
export const WithError: Story = { decorators: [failed] };
