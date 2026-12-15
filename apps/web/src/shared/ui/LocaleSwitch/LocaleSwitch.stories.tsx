import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { pending, failed } from '../story-states';
import { useArgs } from 'storybook/preview-api';
import { LocaleSwitch } from './LocaleSwitch';

const meta = {
  title: 'Shared/Actions/LocaleSwitch',
  component: LocaleSwitch,
  args: { value: 'ru', label: 'Сменить язык', onChange: () => {} },
  render: function Render(args) {
    const [, update] = useArgs();
    return <LocaleSwitch {...args} onChange={(value) => update({ value })} />;
  },
} satisfies Meta<typeof LocaleSwitch>;

export default meta;

type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Loading: Story = { decorators: [pending] };
export const Disabled: Story = { args: { disabled: true } };
export const WithError: Story = { decorators: [failed] };
export const English: Story = { args: { value: 'en' } };
