import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { pending } from '../story-states';
import { Input } from './Input';

const meta = {
  title: 'Shared/Forms/Input',
  component: Input,
  args: { 'aria-label': 'Название', placeholder: 'Введите текст' },
} satisfies Meta<typeof Input>;

export default meta;

type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Loading: Story = { decorators: [pending] };
export const Disabled: Story = { args: { disabled: true } };
export const WithError: Story = { args: { 'aria-invalid': true, defaultValue: '?' } };
