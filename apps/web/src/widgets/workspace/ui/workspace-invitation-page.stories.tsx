import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useEffect } from 'react';

import { WorkspaceInvitationPage } from './workspace-invitation-page';
import { WorkspaceStoryFixture } from './workspace-story-fixture';

const meta = {
  component: WorkspaceInvitationPage,
  parameters: { nextjs: { appDirectory: true } },
  decorators: [
    (Story) => {
      useEffect(() => {
        const original = window.location.href;
        const preview = new URL(original);
        preview.hash = 'a'.repeat(43);
        window.history.replaceState(window.history.state, '', preview);
        window.dispatchEvent(new Event('hashchange'));
        return () => window.history.replaceState(window.history.state, '', original);
      }, []);
      return <Story />;
    },
  ],
} satisfies Meta<typeof WorkspaceInvitationPage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <WorkspaceStoryFixture mode="active">{() => <WorkspaceInvitationPage />}</WorkspaceStoryFixture>
  ),
};
export const Loading: Story = {
  render: () => (
    <WorkspaceStoryFixture mode="loading">
      {() => <WorkspaceInvitationPage />}
    </WorkspaceStoryFixture>
  ),
};
export const Disabled: Story = {
  render: () => (
    <WorkspaceStoryFixture mode="revoked">
      {() => <WorkspaceInvitationPage />}
    </WorkspaceStoryFixture>
  ),
};
export const Expired: Story = {
  render: () => (
    <WorkspaceStoryFixture mode="expired">
      {() => <WorkspaceInvitationPage />}
    </WorkspaceStoryFixture>
  ),
};
export const WithError: Story = {
  render: () => (
    <WorkspaceStoryFixture mode="error">{() => <WorkspaceInvitationPage />}</WorkspaceStoryFixture>
  ),
};
