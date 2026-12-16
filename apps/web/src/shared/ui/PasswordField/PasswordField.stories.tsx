import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { pending } from '../story-states';
import { PasswordField } from './PasswordField';

const meta = {
  title: 'Shared/Forms/PasswordField',
  component: PasswordField,
  args: { label: 'Пароль', toggleLabel: 'Показать пароль' },
} satisfies Meta<typeof PasswordField>;

export default meta;

type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Loading: Story = { decorators: [pending] };
export const Disabled: Story = { args: { disabled: true } };
export const WithError: Story = { args: { error: 'Проверьте значение' } };
