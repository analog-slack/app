import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { pending, failed } from '../story-states';
import { DragHandle } from './DragHandle';

const meta = {
  title: 'Shared/Actions/DragHandle',
  component: DragHandle,
  args: { label: 'Переместить', onClick: () => {} },
} satisfies Meta<typeof DragHandle>;

export default meta;

type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Loading: Story = { decorators: [pending] };
export const Disabled: Story = { args: { disabled: true } };
export const WithError: Story = { decorators: [failed] };
