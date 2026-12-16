import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { pending } from '../story-states';
import { Select } from './Select';

const meta = {
  title: 'Shared/Forms/Select',
  component: Select,
  args: {
    label: 'Доступ',
    children: (
      <>
        <option value="private">Только я</option>
        <option value="team">Команда</option>
      </>
    ),
  },
} satisfies Meta<typeof Select>;

export default meta;

type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Loading: Story = { decorators: [pending] };
export const Disabled: Story = { args: { disabled: true } };
export const WithError: Story = { args: { error: 'Проверьте значение' } };
