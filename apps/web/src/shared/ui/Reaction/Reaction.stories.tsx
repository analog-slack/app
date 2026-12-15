import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { pending, failed } from '../story-states';
import { useArgs } from 'storybook/preview-api';
import { Reaction } from './Reaction';

const meta = {
  title: 'Shared/Data/Reaction',
  component: Reaction,
  args: { emoji: '👍', label: 'Нравится', count: 7, selected: false, onChange: () => {} },
  render: function Render(args) {
    const [, update] = useArgs();
    return (
      <Reaction
        {...args}
        onChange={(selected) => update({ selected, count: args.count + (selected ? 1 : -1) })}
      />
    );
  },
} satisfies Meta<typeof Reaction>;

export default meta;

type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Loading: Story = { decorators: [pending] };
export const Disabled: Story = { args: { disabled: true } };
export const WithError: Story = { decorators: [failed] };
export const Selected: Story = { args: { selected: true } };
