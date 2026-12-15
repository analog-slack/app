import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { AppShell } from './app-shell';
import { ShellFixture } from './shell-fixture';

const meta = {
  component: AppShell,
  parameters: { layout: 'fullscreen', nextjs: { appDirectory: true } },
  args: { children: null },
} satisfies Meta<typeof AppShell>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: (args) => (
    <ShellFixture>
      <AppShell {...args} />
    </ShellFixture>
  ),
};
export const Loading: Story = {
  render: (args) => (
    <ShellFixture state="pending">
      <AppShell {...args} />
    </ShellFixture>
  ),
};
export const Disabled: Story = {
  render: (args) => (
    <ShellFixture>
      <div inert>
        <AppShell {...args} />
      </div>
    </ShellFixture>
  ),
};
export const WithError: Story = {
  render: (args) => (
    <ShellFixture state="error">
      <AppShell {...args} />
    </ShellFixture>
  ),
};
export const Empty: Story = {
  render: (args) => (
    <ShellFixture state="empty">
      <AppShell {...args} />
    </ShellFixture>
  ),
};
