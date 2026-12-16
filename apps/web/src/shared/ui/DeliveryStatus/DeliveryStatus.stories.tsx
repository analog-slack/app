import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { inactive } from '../story-states';
import { DeliveryStatus } from './DeliveryStatus';

const meta = {
  title: 'Shared/Feedback/DeliveryStatus',
  component: DeliveryStatus,
  args: { variant: 'sent', label: 'Отправлено' },
} satisfies Meta<typeof DeliveryStatus>;

export default meta;

type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Loading: Story = { args: { variant: 'sending', label: 'Отправка' } };
export const Disabled: Story = { decorators: [inactive] };
export const WithError: Story = { args: { variant: 'error', label: 'Не отправлено' } };
export const Delivered: Story = { args: { variant: 'delivered', label: 'Доставлено' } };
