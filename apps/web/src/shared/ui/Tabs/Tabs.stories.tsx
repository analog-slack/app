import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { pending, failed } from '../story-states';
import { Tabs } from './Tabs';

const meta = {
  title: 'Shared/Navigation/Tabs',
  component: Tabs,
  args: {
    label: 'Разделы',
    items: [
      { label: 'Все', value: 'all', content: 'Все сообщения' },
      { label: 'Мои', value: 'mine', content: 'Мои сообщения' },
    ],
  },
} satisfies Meta<typeof Tabs>;

export default meta;

type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Loading: Story = { decorators: [pending] };
export const Disabled: Story = {
  args: {
    items: [
      { label: 'Все', value: 'all', content: 'Список' },
      { label: 'Мои', value: 'mine', content: '', disabled: true },
    ],
  },
};
export const WithError: Story = { decorators: [failed] };
