import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { pending, inactive, failed } from '../story-states';
import { Reveal } from './Reveal';

const meta = {
  title: 'Shared/Brand/Reveal',
  component: Reveal,
  args: { children: 'Taskroom' },
} satisfies Meta<typeof Reveal>;

export default meta;

type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Loading: Story = { decorators: [pending] };
export const Disabled: Story = { decorators: [inactive] };
export const WithError: Story = { decorators: [failed] };
