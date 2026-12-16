import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { pending } from '../story-states';
import { SearchField } from './SearchField';

const meta = {
  title: 'Shared/Forms/SearchField',
  component: SearchField,
  args: { label: 'Поиск', placeholder: 'Введите текст' },
} satisfies Meta<typeof SearchField>;

export default meta;

type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Loading: Story = { decorators: [pending] };
export const Disabled: Story = { args: { disabled: true } };
export const WithError: Story = { args: { error: 'Проверьте значение' } };
