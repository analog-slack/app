import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { inactive, failed } from '../story-states';
import { Activity } from './Activity';

const meta = {
  title: 'Shared/Feedback/Activity',
  component: Activity,
  args: { label: 'Анна печатает' },
} satisfies Meta<typeof Activity>;

export default meta;

type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Loading: Story = { args: { label: 'Загрузка…' } };
export const Disabled: Story = { decorators: [inactive] };
export const WithError: Story = { decorators: [failed] };
