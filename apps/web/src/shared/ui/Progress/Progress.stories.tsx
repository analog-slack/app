import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { inactive } from '../story-states';
import { Progress } from './Progress';

const meta = {
  title: 'Shared/Feedback/Progress',
  component: Progress,
  args: { label: 'Загрузка файла', value: 64 },
} satisfies Meta<typeof Progress>;

export default meta;

type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Loading: Story = { args: { value: 12 } };
export const Disabled: Story = { decorators: [inactive] };
export const WithError: Story = { args: { variant: 'destructive' } };
