import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { pending } from '../story-states';
import { DateField } from './DateField';

const meta = {
  title: 'Shared/Forms/DateField',
  component: DateField,
  args: { label: 'Дата', defaultValue: '2026-12-15' },
} satisfies Meta<typeof DateField>;

export default meta;

type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Loading: Story = { decorators: [pending] };
export const Disabled: Story = { args: { disabled: true } };
export const WithError: Story = { args: { error: 'Проверьте значение' } };
