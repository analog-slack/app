import { getAuthProfileQueryKey, type WorkspaceSummaryDto } from '@packages/api';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';

import { I18nProvider } from '@/shared/i18n';

import { installWorkspaceTransport } from './workspace-fixture-transport';

const user = {
  id: 'f5a7a1ed-7bb9-4d28-bc1b-5a56fdf822ee',
  username: 'Taylor Smith',
  email: 'taylor@example.test',
  avatarUrl: null,
};
const workspaceId = '54efbd83-3be1-48fc-8d93-2f4aa5253a6f';

export function WorkspaceStoryFixture({
  children,
  mode = 'default',
  access = 'owner',
}: {
  children: (id: string) => ReactNode;
  mode?: 'default' | 'loading' | 'error' | 'empty' | 'active' | 'expired' | 'revoked';
  access?: WorkspaceSummaryDto['role'];
}) {
  const [client] = useState(() => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(getAuthProfileQueryKey(), user);
    const workspace = {
      id: workspaceId,
      name: 'Analog Studio',
      slug: 'analog-studio',
      ownerId: user.id,
      createdAt: '2026-11-26T12:00:00.000Z',
      role: access,
      memberCount: 1,
      projectCount: 0,
    } satisfies WorkspaceSummaryDto;
    const url = '/workspaces/' + workspace.id;
    installWorkspaceTransport(({ url: path }) => {
      if (mode === 'loading') return new Promise(() => {});
      if (mode === 'error') return { status: 503 };
      if (path === '/workspaces') return { data: mode === 'empty' ? [] : [workspace] };
      if (path === '/workspaces/invitations/preview') {
        if (mode === 'expired' || mode === 'revoked') return { data: { status: mode } };
        return { data: { status: 'active', workspaceName: workspace.name } };
      }
      if (path === url) return { data: workspace };
      if (path === url + '/members') {
        return {
          data: [{ userId: user.id, username: user.username, role: access, avatarUrl: null }],
        };
      }
      if (path === url + '/projects' || path === url + '/invitations') return { data: [] };
      return { status: 404 };
    });
    return queryClient;
  });

  return (
    <QueryClientProvider client={client}>
      <I18nProvider initialLocale="ru">{children(workspaceId)}</I18nProvider>
    </QueryClientProvider>
  );
}
