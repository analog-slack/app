import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { within } from 'storybook/test';

import { AccountMenu } from './account-menu';
import { AuthBoundary } from './auth-boundary';
import { AuthStoryFixture } from './auth-story-fixture';

const meta = {
  component: AccountMenu,
  parameters: { nextjs: { appDirectory: true } },
} satisfies Meta<typeof AccountMenu>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <AuthStoryFixture signedIn response="success">
      <AccountMenu />
    </AuthStoryFixture>
  ),
};

export const Loading: Story = {
  render: () => (
    <AuthStoryFixture>
      <AuthBoundary mode="protected">
        <AccountMenu />
      </AuthBoundary>
    </AuthStoryFixture>
  ),
};

export const Disabled: Story = {
  render: () => (
    <AuthStoryFixture signedIn>
      <AccountMenu />
    </AuthStoryFixture>
  ),
  play: async ({ canvas, canvasElement, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Меню профиля' }));
    const menu = within(canvasElement.ownerDocument.body);
    await userEvent.click(await menu.findByRole('menuitem', { name: 'Выйти' }));
  },
};

export const WithError: Story = {
  render: () => (
    <AuthStoryFixture signedIn response="error">
      <AccountMenu />
    </AuthStoryFixture>
  ),
  play: Disabled.play,
};
