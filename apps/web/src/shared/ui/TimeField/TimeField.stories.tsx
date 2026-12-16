import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { pending } from '../story-states';
import { TimeField } from './TimeField';

const meta = {
  title: 'Shared/Forms/TimeField',
  component: TimeField,
  args: { label: 'Время', defaultValue: '12:45' },
} satisfies Meta<typeof TimeField>;

export default meta;

type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Loading: Story = { decorators: [pending] };
export const Disabled: Story = { args: { disabled: true } };
export const WithError: Story = { args: { error: 'Проверьте значение' } };
