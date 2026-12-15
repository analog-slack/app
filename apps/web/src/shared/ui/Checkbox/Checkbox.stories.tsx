import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { pending } from '../story-states';
import { Checkbox } from './Checkbox';

const meta = {
  title: 'Shared/Forms/Checkbox',
  component: Checkbox,
  args: { label: 'Уведомления' },
} satisfies Meta<typeof Checkbox>;

export default meta;

type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Loading: Story = { decorators: [pending] };
export const Disabled: Story = { args: { disabled: true } };
export const WithError: Story = { args: { 'aria-invalid': true } };
export const Checked: Story = { args: { defaultChecked: true } };
