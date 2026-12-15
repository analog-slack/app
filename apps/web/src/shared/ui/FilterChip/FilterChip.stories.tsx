import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { pending, failed } from '../story-states';
import { FilterChip } from './FilterChip';

const meta = {
  title: 'Shared/Actions/FilterChip',
  component: FilterChip,
  args: { label: 'Мои задачи', removeLabel: 'Удалить фильтр', onRemove: () => {} },
} satisfies Meta<typeof FilterChip>;

export default meta;

type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Loading: Story = { decorators: [pending] };
export const Disabled: Story = { args: { disabled: true } };
export const WithError: Story = { decorators: [failed] };
