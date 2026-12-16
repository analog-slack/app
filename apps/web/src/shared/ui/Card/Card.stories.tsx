import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { pending, inactive, failed } from '../story-states';
import { Card } from './Card';

const meta = {
  title: 'Shared/Data/Card',
  component: Card,
  args: { children: 'Обсуждение релиза' },
} satisfies Meta<typeof Card>;

export default meta;

type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Loading: Story = { decorators: [pending] };
export const Disabled: Story = { decorators: [inactive] };
export const WithError: Story = { decorators: [failed] };
export const Selected: Story = { args: { variant: 'selected' } };
export const Dashed: Story = { args: { variant: 'dashed' } };
