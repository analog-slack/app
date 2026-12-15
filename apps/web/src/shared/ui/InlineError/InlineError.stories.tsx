import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { pending, inactive } from '../story-states';
import { InlineError } from './InlineError';

const meta = {
  title: 'Shared/Feedback/InlineError',
  component: InlineError,
  args: { children: 'Введите название' },
} satisfies Meta<typeof InlineError>;

export default meta;

type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Loading: Story = { decorators: [pending] };
export const Disabled: Story = { decorators: [inactive] };
export const WithError: Story = {
  args: { children: 'Значение уже используется. Введите другое.' },
};
