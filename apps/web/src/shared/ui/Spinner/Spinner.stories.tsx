import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { inactive } from '../story-states';
import { Spinner } from './Spinner';

const meta = {
  title: 'Shared/Feedback/Spinner',
  component: Spinner,
  args: { label: 'Загрузка' },
} satisfies Meta<typeof Spinner>;

export default meta;

type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Loading: Story = { args: { className: 'size-8 text-primary' } };
export const Disabled: Story = { decorators: [inactive] };
export const WithError: Story = { args: { className: 'text-destructive' } };
