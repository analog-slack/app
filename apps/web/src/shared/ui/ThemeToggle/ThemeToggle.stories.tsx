import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useGlobals } from 'storybook/preview-api';
import { pending, failed } from '../story-states';
import { ThemeToggle } from './ThemeToggle';

const meta = {
  title: 'Shared/Actions/ThemeToggle',
  component: ThemeToggle,
  args: { label: 'Сменить тему', onToggle: () => {} },
  render: function Render(args) {
    const [globals, update] = useGlobals();
    return (
      <ThemeToggle
        {...args}
        onToggle={() => update({ theme: globals.theme === 'dark' ? 'light' : 'dark' })}
      />
    );
  },
} satisfies Meta<typeof ThemeToggle>;

export default meta;

type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Loading: Story = { decorators: [pending] };
export const Disabled: Story = { args: { disabled: true } };
export const WithError: Story = { decorators: [failed] };
