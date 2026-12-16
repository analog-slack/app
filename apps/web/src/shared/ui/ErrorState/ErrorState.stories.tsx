import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { ErrorState } from './ErrorState';

const meta = {
  title: 'Shared/Feedback/ErrorState',
  component: ErrorState,
  args: { message: 'Не удалось загрузить данные', retryLabel: 'Повторить', onRetry: () => {} },
} satisfies Meta<typeof ErrorState>;

export default meta;

type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Loading: Story = { args: { loading: true } };
export const Disabled: Story = { args: { disabled: true } };
export const WithError: Story = { args: { message: 'Соединение прервано' } };
