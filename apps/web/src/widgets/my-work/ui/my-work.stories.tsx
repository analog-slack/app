import {
  getAuthProfileQueryKey,
  getWorkspacesListMembersQueryKey,
  getWorkspacesListProjectsQueryKey,
  getWorkspacesListQueryKey,
  initApiTransport,
  type AuthUserDto,
  type WorkspaceMemberDto,
  type WorkspaceProjectDto,
  type WorkspaceSummaryDto,
} from '@packages/api';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useState, type ReactNode } from 'react';

import { I18nProvider } from '@/shared/i18n';

import { MyWork } from './my-work';

const user: AuthUserDto = {
  id: 'member-ada',
  username: 'Ada Lovelace',
  email: 'ada@example.test',
  avatarUrl: null,
};
const workspace: WorkspaceSummaryDto = {
  id: 'workspace-design',
  name: 'Design Studio',
  slug: 'design',
  role: 'owner',
  memberCount: 2,
  projectCount: 1,
  ownerId: user.id,
  createdAt: null,
};
const project: WorkspaceProjectDto = {
  id: 'project-web',
  workspaceId: workspace.id,
  name: 'Web',
  description: null,
  createdAt: null,
};
const members: WorkspaceMemberDto[] = [
  {
    userId: user.id,
    username: user.username,
    role: 'owner',
    avatarUrl: null,
    joinedAt: null,
  },
  {
    userId: 'member-sam',
    username: 'Sam Lee',
    role: 'member',
    avatarUrl: null,
    joinedAt: null,
  },
];

type MyWorkFixtureMode = 'ready' | 'loading' | 'error';

function MyWorkFixture({
  children,
  mode = 'ready',
  disabled = false,
}: {
  children: ReactNode;
  mode?: MyWorkFixtureMode;
  disabled?: boolean;
}) {
  const [client] = useState(() => {
    const cache = new QueryClient({
      defaultOptions: { queries: { retry: false, staleTime: 60_000 } },
    });
    if (mode === 'ready') {
      cache.setQueryData(getAuthProfileQueryKey(), user);
      cache.setQueryData(getWorkspacesListQueryKey(), [workspace]);
      cache.setQueryData(getWorkspacesListProjectsQueryKey(workspace.id), [project]);
      cache.setQueryData(getWorkspacesListMembersQueryKey(workspace.id), members);
    }
    if (mode === 'loading') {
      initApiTransport(() => new Promise<never>(() => {}));
    }
    if (mode === 'error') {
      initApiTransport(async () => {
        throw new Error('Unavailable');
      });
    }
    return cache;
  });
  return (
    <QueryClientProvider client={client}>
      <I18nProvider initialLocale="ru">
        <div inert={disabled || undefined} className={disabled ? 'opacity-50' : undefined}>
          {children}
        </div>
      </I18nProvider>
    </QueryClientProvider>
  );
}

const meta = {
  component: MyWork,
  parameters: { nextjs: { appDirectory: true } },
} satisfies Meta<typeof MyWork>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <MyWorkFixture>
      <MyWork />
    </MyWorkFixture>
  ),
};

export const Loading: Story = {
  render: () => (
    <MyWorkFixture mode="loading">
      <MyWork />
    </MyWorkFixture>
  ),
};

export const Disabled: Story = {
  render: () => (
    <MyWorkFixture disabled>
      <MyWork />
    </MyWorkFixture>
  ),
};

export const WithError: Story = {
  render: () => (
    <MyWorkFixture mode="error">
      <MyWork />
    </MyWorkFixture>
  ),
};
