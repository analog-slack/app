import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { pending, inactive, failed } from '../story-states';
import { ROUTES } from '@/shared/config';
import { SourceChip } from './SourceChip';

const meta = {
  title: 'Shared/Data/SourceChip',
  component: SourceChip,
  args: { href: ROUTES.PROFILE, label: 'Анна' },
} satisfies Meta<typeof SourceChip>;

export default meta;

type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Loading: Story = { decorators: [pending] };
export const Disabled: Story = { decorators: [inactive] };
export const WithError: Story = { decorators: [failed] };
