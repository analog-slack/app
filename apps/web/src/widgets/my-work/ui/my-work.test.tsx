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
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { expect, it, vi } from 'vitest';

import { ROUTES } from '@/shared/config';
import { dictionaries, I18nProvider } from '@/shared/i18n';

import { MyWork } from './my-work';

const router = vi.hoisted(() => ({ refresh: vi.fn(), replace: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => router }));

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

function renderWithClient(client: QueryClient) {
  return render(
    <QueryClientProvider client={client}>
      <I18nProvider initialLocale="ru">
        <MyWork />
      </I18nProvider>
    </QueryClientProvider>,
  );
}

function renderMyWork({
  projects = [project],
  workspaces = [workspace],
}: {
  projects?: WorkspaceProjectDto[];
  workspaces?: WorkspaceSummaryDto[];
} = {}) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: 60_000 } },
  });
  client.setQueryData(getAuthProfileQueryKey(), user);
  client.setQueryData(getWorkspacesListQueryKey(), workspaces);
  for (const item of workspaces) {
    client.setQueryData(getWorkspacesListProjectsQueryKey(item.id), projects);
    client.setQueryData(getWorkspacesListMembersQueryKey(item.id), members);
  }
  return renderWithClient(client);
}

function renderMyWorkWithRequests() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return renderWithClient(client);
}

function installTransport(
  reply: (config: InternalAxiosRequestConfig) => { status?: number; data?: unknown },
) {
  const client = axios.create({
    adapter: async (config) => {
      const { status = 200, data } = reply(config);
      const response = { status, data, config, statusText: String(status), headers: {} };
      if (status >= 400) {
        throw new AxiosError('My Work request failed', undefined, config, undefined, response);
      }
      return response;
    },
  });
  initApiTransport(async (config) => (await client.request(config)).data);
}

it(
  'shows tasks assigned to the current user and opens them from the board',
  { timeout: 30_000 },
  async () => {
    const userEventSetup = userEvent.setup();
    renderMyWork();

    expect(await screen.findByRole('heading', { name: 'Моя работа' })).toBeInTheDocument();
    expect(screen.getByText(dictionaries.ru.desk.mock.requirements.title)).toBeVisible();
    expect(screen.getByText(dictionaries.ru.desk.mock.cardLayout.title)).toBeVisible();
    expect(screen.getByText(dictionaries.ru.desk.mock.taskForm.title)).toBeVisible();
    expect(
      screen.queryByText(dictionaries.ru.desk.mock.notifications.title),
    ).not.toBeInTheDocument();

    const openTask = screen.getByRole('link', {
      name: `Открыть задачу: ${dictionaries.ru.desk.mock.requirements.title}`,
    });
    expect(openTask).toHaveAttribute(
      'href',
      `${ROUTES.PROJECT_TASKS(workspace.id, project.id)}?task=mock-requirements`,
    );

    await userEventSetup.click(
      screen.getByRole('tab', { name: dictionaries.ru.myWork.tabs.review }),
    );
    expect(screen.getByText(dictionaries.ru.myWork.empty.review)).toBeVisible();
    expect(screen.getByText(dictionaries.ru.myWork.empty.reviewHint)).toBeVisible();
    expect(screen.queryByText(dictionaries.ru.desk.mock.taskForm.title)).not.toBeInTheDocument();

    await userEventSetup.click(
      screen.getByRole('tab', { name: dictionaries.ru.myWork.tabs.mentions }),
    );
    expect(screen.getByText(dictionaries.ru.myWork.empty.mentions)).toBeVisible();
  },
);

it('switches My Work tabs with the keyboard', { timeout: 20_000 }, async () => {
  const userEventSetup = userEvent.setup();
  renderMyWork();

  const tasksTab = await screen.findByRole('tab', { name: dictionaries.ru.myWork.tabs.tasks });
  tasksTab.focus();
  await userEventSetup.keyboard('{ArrowRight}');

  expect(screen.getByRole('tab', { name: dictionaries.ru.myWork.tabs.review })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  expect(screen.getByText(dictionaries.ru.myWork.empty.review)).toBeVisible();
});

it('shows an empty state when the user has no projects', { timeout: 20_000 }, async () => {
  renderMyWork({ projects: [] });

  expect(await screen.findByText(dictionaries.ru.myWork.empty.tasks)).toBeVisible();
});

it('shows a loader while My Work is loading', { timeout: 20_000 }, () => {
  initApiTransport(() => new Promise(() => {}));
  renderMyWorkWithRequests();

  expect(screen.getByRole('status')).toHaveTextContent(dictionaries.ru.myWork.loading);
});

it('shows the load error and retries My Work', { timeout: 30_000 }, async () => {
  const userEventSetup = userEvent.setup();
  let profileUnavailable = true;

  installTransport(({ url }) => {
    if (url === '/auth/me') {
      return profileUnavailable ? { status: 503 } : { data: user };
    }
    if (url === '/workspaces') return { data: [workspace] };
    if (url === `/workspaces/${workspace.id}/projects`) return { data: [project] };
    if (url === `/workspaces/${workspace.id}/members`) return { data: members };
    return { status: 404 };
  });

  renderMyWorkWithRequests();

  expect(await screen.findByText(dictionaries.ru.myWork.errors.load)).toBeVisible();

  profileUnavailable = false;
  await userEventSetup.click(screen.getByRole('button', { name: dictionaries.ru.auth.retry }));

  expect(await screen.findByText(dictionaries.ru.desk.mock.requirements.title)).toBeVisible();
});
