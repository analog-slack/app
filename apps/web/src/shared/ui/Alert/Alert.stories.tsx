import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { pending, inactive } from '../story-states';
import { Alert } from './Alert';

const meta = {
  title: 'Shared/Feedback/Alert',
  component: Alert,
  args: { title: 'Обновление доступно', children: 'Изменения появятся после перезагрузки.' },
} satisfies Meta<typeof Alert>;

export default meta;

type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Loading: Story = { decorators: [pending] };
export const Disabled: Story = { decorators: [inactive] };
export const WithError: Story = { args: { variant: 'destructive', title: 'Не удалось сохранить' } };
export const Success: Story = {
  args: { variant: 'success', title: 'Данные сохранены', children: null },
};
