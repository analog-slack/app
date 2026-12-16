import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { pending, failed } from '../story-states';
import { NewItems } from './NewItems';

const meta = {
  title: 'Shared/Actions/NewItems',
  component: NewItems,
  args: { label: 'Новые сообщения', onClick: () => {} },
} satisfies Meta<typeof NewItems>;

export default meta;

type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Loading: Story = { decorators: [pending] };
export const Disabled: Story = { args: { disabled: true } };
export const WithError: Story = { decorators: [failed] };
