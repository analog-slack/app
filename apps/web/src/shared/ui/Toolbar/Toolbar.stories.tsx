import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { pending, inactive, failed } from '../story-states';
import { Bold, Italic, Code } from 'lucide-react';
import { Toolbar } from './Toolbar';

const meta = {
  title: 'Shared/Navigation/Toolbar',
  component: Toolbar,
  args: {
    label: 'Форматирование',
    items: [
      { value: 'bold', icon: Bold, label: 'Жирный', pressed: true },
      { value: 'italic', icon: Italic, label: 'Курсив' },
      { value: 'code', icon: Code, label: 'Код' },
    ],
    onAction: () => {},
  },
} satisfies Meta<typeof Toolbar>;

export default meta;

type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Loading: Story = { decorators: [pending] };
export const Disabled: Story = { decorators: [inactive] };
export const WithError: Story = { decorators: [failed] };
