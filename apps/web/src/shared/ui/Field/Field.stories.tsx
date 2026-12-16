import { Input } from '../Input/Input';
import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { pending, inactive } from '../story-states';
import { Field } from './Field';

const meta = {
  title: 'Shared/Forms/Field',
  component: Field,
  args: { label: 'Задача', children: (attrs) => <Input {...attrs} /> },
} satisfies Meta<typeof Field>;

export default meta;

type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Loading: Story = { decorators: [pending] };
export const Disabled: Story = { decorators: [inactive] };
export const WithError: Story = { args: { error: 'Проверьте значение' } };
