import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { pending, inactive, failed } from '../story-states';
import { Accordion } from './Accordion';

const meta = {
  title: 'Shared/Navigation/Accordion',
  component: Accordion,
  args: { title: 'Подробнее', children: 'Доступ открыт участникам команды' },
} satisfies Meta<typeof Accordion>;

export default meta;

type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Loading: Story = { decorators: [pending] };
export const Disabled: Story = { decorators: [inactive] };
export const WithError: Story = { decorators: [failed] };
export const Expanded: Story = { args: { defaultOpen: true } };
