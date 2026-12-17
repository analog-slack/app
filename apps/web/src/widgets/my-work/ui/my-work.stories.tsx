import {
  getAuthProfileQueryKey,
  getWorkspacesListMembersQueryKey,
  getWorkspacesListProjectsQueryKey,
  getWorkspacesListQueryKey,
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

function MyWorkFixture({ children }: { children: ReactNode }) {
  const [client] = useState(() => {
    const cache = new QueryClient({
      defaultOptions: { queries: { retry: false, staleTime: 60_000 } },
    });
    cache.setQueryData(getAuthProfileQueryKey(), user);
    cache.setQueryData(getWorkspacesListQueryKey(), [workspace]);
    cache.setQueryData(getWorkspacesListProjectsQueryKey(workspace.id), [project]);
    cache.setQueryData(getWorkspacesListMembersQueryKey(workspace.id), members);
    return cache;
  });
  return (
    <QueryClientProvider client={client}>
      <I18nProvider initialLocale="ru">{children}</I18nProvider>
    </QueryClientProvider>
  );
}

const meta = {
  component: MyWork,
  parameters: { nextjs: { appDirectory: true } },
  decorators: [
    (Story) => (
      <MyWorkFixture>
        <Story />
      </MyWorkFixture>
    ),
  ],
} satisfies Meta<typeof MyWork>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
