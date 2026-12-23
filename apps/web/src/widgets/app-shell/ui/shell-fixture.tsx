import {
  getAuthProfileQueryKey,
  getWorkspacesListQueryKey,
  getWorkspacesListProjectsQueryKey,
  initApiTransport,
  type WorkspaceProjectDto,
  type WorkspaceSummaryDto,
} from '@packages/api';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';

import { I18nProvider } from '@/shared/i18n';

const user = { id: 'user', username: 'Анна Орлова', email: 'anna@example.test', avatarUrl: null };
const workspace = {
  id: 'design',
  name: 'Design Studio',
  slug: 'design',
  role: 'owner',
  memberCount: 5,
  projectCount: 2,
  ownerId: user.id,
  createdAt: null,
} satisfies WorkspaceSummaryDto;

export function ShellFixture({
  children,
  state = 'ready',
}: {
  children: ReactNode;
  state?: 'ready' | 'pending' | 'error' | 'empty';
}) {
  const [client] = useState(() => {
    const cache = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    cache.setQueryData(getAuthProfileQueryKey(), user);
    initApiTransport(() =>
      state === 'pending' ? new Promise(() => {}) : Promise.reject(new Error('offline')),
    );
    if (state === 'ready' || state === 'empty') {
      cache.setQueryData(
        getWorkspacesListQueryKey(),
        state === 'empty'
          ? []
          : [workspace, { ...workspace, id: 'team', name: 'Team', slug: 'team', projectCount: 0 }],
      );
      cache.setQueryData(
        getWorkspacesListProjectsQueryKey(workspace.id),
        ['Web', 'Mobile'].map(
          (name) =>
            ({
              id: name.toLowerCase(),
              name,
              workspaceId: workspace.id,
              description: null,
              ownerId: user.id,
              role: 'owner',
              createdAt: null,
              updatedAt: null,
              archivedAt: null,
            }) satisfies WorkspaceProjectDto,
        ),
      );
      cache.setQueryData(getWorkspacesListProjectsQueryKey('team'), []);
    }
    return cache;
  });

  return (
    <QueryClientProvider client={client}>
      <I18nProvider initialLocale="ru">{children}</I18nProvider>
    </QueryClientProvider>
  );
}
