import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { pending } from '../story-states';
import { TextField } from './TextField';

const meta = {
  title: 'Shared/Forms/TextField',
  component: TextField,
  args: { label: 'Название', placeholder: 'Введите текст' },
} satisfies Meta<typeof TextField>;

export default meta;

type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Loading: Story = { decorators: [pending] };
export const Disabled: Story = { args: { disabled: true } };
export const WithError: Story = { args: { error: 'Проверьте значение' } };
